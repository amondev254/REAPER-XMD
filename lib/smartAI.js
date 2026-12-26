import axios from 'axios';

// ===== BEGIN AI CONFIG (managed by .chatbotapi) =====
const AI_PROVIDER = 'groq';
const AI_API_KEY  = process.env.GROQ_API_KEY || '';
const AI_URL      = 'https://api.groq.com/openai/v1/chat/completions';
const AI_MODELS   = ['llama-3.1-8b-instant', 'llama-3.3-70b-versatile'];
// ===== END AI CONFIG =====

const MAX_TURNS  = 12;
const TIMEOUT_MS = 12000;

const GATEWAY_KEY = process.env.VERCEL_AI_GATEWAY_KEY || process.env.AI_GATEWAY_API_KEY || '';
const NEURO_KEY = process.env.OPENROUTER_NEURO_KEY || process.env.OPENROUTER_API_KEY || '';

/* ------------------------------------------------------------------ *
 * Provider registry
 * ------------------------------------------------------------------ */

function openAICompatible({ name, url, key, models }) {
    return {
        name,
        key,
        models,
        async call(model, messages) {
            const { data, status } = await axios.post(url, {
                model,
                messages,
                temperature: 0.8,
                max_tokens: 700,
            }, {
                timeout: TIMEOUT_MS,
                headers: {
                    Authorization: `Bearer ${key}`,
                    'Content-Type': 'application/json',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
                    'Accept': 'application/json',
                    'HTTP-Referer': 'https://github.com/amondev254/REAPER-XMD',
                    'X-Title': 'REAPER XMD',
                },
                validateStatus: () => true,
            });
            if (status < 200 || status >= 300) {
                throw new Error(data?.error?.message || `HTTP ${status}`);
            }
            const txt = data?.choices?.[0]?.message?.content;
            return (txt && String(txt).trim()) || null;
        },
    };
}

function geminiProvider(key) {
    const models = ['gemini-1.5-flash', 'gemini-1.5-flash-8b'];
    return {
        name: 'gemini',
        key,
        models,
        async call(model, messages) {
            const sys = messages.filter(m => m.role === 'system').map(m => m.content).join('\n');
            const contents = messages
                .filter(m => m.role !== 'system')
                .map(m => ({
                    role: m.role === 'assistant' ? 'model' : 'user',
                    parts: [{ text: m.content }],
                }));
            const body = { contents };
            if (sys) body.systemInstruction = { parts: [{ text: sys }] };

            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
            const { data, status } = await axios.post(url, body, {
                timeout: TIMEOUT_MS,
                headers: { 'Content-Type': 'application/json' },
                validateStatus: () => true,
            });
            if (status < 200 || status >= 300) {
                throw new Error(data?.error?.message || `HTTP ${status}`);
            }
            const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text;
            return (txt && String(txt).trim()) || null;
        },
    };
}

function pollinationsProvider() {
    return {
        name: 'pollinations',
        key: 'keyless',
        models: ['openai'],
        async call(_model, messages) {
            const { data, status } = await axios.post('https://text.pollinations.ai/openai', {
                model: 'openai',
                messages,
            }, {
                timeout: TIMEOUT_MS,
                headers: { 'Content-Type': 'application/json' },
                validateStatus: () => true,
            });
            if (status < 200 || status >= 300) {
                throw new Error(`HTTP ${status}`);
            }
            const txt = typeof data === 'string'
                ? data
                : data?.choices?.[0]?.message?.content;
            return (txt && String(txt).trim()) || null;
        },
    };
}

function buildChain() {
    const chain = [];
    const seen = new Set();
    const add = (p) => { if (p && !seen.has(p.name)) { seen.add(p.name); chain.push(p); } };

    if (AI_API_KEY) {
        if (AI_PROVIDER === 'gemini') {
            add(geminiProvider(AI_API_KEY));
        } else {
            add(openAICompatible({ name: AI_PROVIDER, url: AI_URL, key: AI_API_KEY, models: AI_MODELS }));
        }
    }

    if (process.env.GROQ_API_KEY) add(openAICompatible({
        name: 'groq',
        url: 'https://api.groq.com/openai/v1/chat/completions',
        key: process.env.GROQ_API_KEY,
        models: ['llama-3.1-8b-instant', 'llama-3.3-70b-versatile'],
    }));
    if (process.env.GEMINI_API_KEY) add(geminiProvider(process.env.GEMINI_API_KEY));
    if (process.env.OPENAI_API_KEY) add(openAICompatible({
        name: 'openai',
        url: 'https://api.openai.com/v1/chat/completions',
        key: process.env.OPENAI_API_KEY,
        models: ['gpt-4o-mini', 'gpt-3.5-turbo'],
    }));
    if (process.env.OPENROUTER_API_KEY) add(openAICompatible({
        name: 'openrouter',
        url: 'https://openrouter.ai/api/v1/chat/completions',
        key: process.env.OPENROUTER_API_KEY,
        models: ['meta-llama/llama-3.3-70b-instruct:free', 'google/gemini-2.0-flash-exp:free'],
    }));
    if (GATEWAY_KEY) add(openAICompatible({
        name: 'gateway',
        url: 'https://ai-gateway.vercel.sh/v1/chat/completions',
        key: GATEWAY_KEY,
        models: ['groq/llama-3.1-8b-instant', 'openai/gpt-4o-mini'],
    }));

    // Neuro Brain (OpenRouter) - set OPENROUTER_API_KEY in env
    if (NEURO_KEY) add(openAICompatible({
        name: 'openrouter-neuro',
        url: 'https://openrouter.ai/api/v1/chat/completions',
        key: NEURO_KEY,
        models: ['meta-llama/llama-3.3-70b-instruct', 'google/gemini-2.0-flash-exp:free'],
    }));

    add(pollinationsProvider());

    return chain;
}

/* ------------------------------------------------------------------ *
 * Conversation memory
 * ------------------------------------------------------------------ */
const memory = new Map();

function _hist(key) { if (!memory.has(key)) memory.set(key, []); return memory.get(key); }
function clearMemory(key) { if (key) memory.delete(key); else memory.clear(); }
function pushTurn(key, role, text) {
    if (!key || !text) return;
    const h = _hist(key);
    h.push({ role, content: String(text).slice(0, 1500) });
    while (h.length > MAX_TURNS * 2) h.shift();
}

/* ------------------------------------------------------------------ *
 * Public API
 * ------------------------------------------------------------------ */

export async function ask({ key, system = '', user, remember = true }) {
    if (!user || !String(user).trim()) return null;
    const userText = String(user).trim();

    const history = key ? _hist(key).slice() : [];
    const messages = [];
    if (system) messages.push({ role: 'system', content: system });
    for (const t of history) messages.push({ role: t.role, content: t.content });
    messages.push({ role: 'user', content: userText });

    let reply = null;
    const chain = buildChain();

    outer:
    for (const provider of chain) {
        for (const model of provider.models) {
            try {
                reply = await provider.call(model, messages);
                if (reply) break outer;
            } catch (e) {
                console.error('[AI]', provider.name, model, e.message);
            }
        }
    }

    if (reply && remember && key) {
        pushTurn(key, 'user', userText);
        pushTurn(key, 'assistant', reply);
    }
    return reply;
}

export async function generateImage(prompt, { width = 1024, height = 1024 } = {}) {
    if (!prompt || !String(prompt).trim()) return null;
    const seed = Math.floor(Math.random() * 1e9);
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(String(prompt).trim())}` +
        `?width=${width}&height=${height}&seed=${seed}&nologo=true&model=flux`;
    try {
        const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 90000 });
        const buf = Buffer.from(res.data);
        if (!buf || buf.length < 1024) return null;
        return buf;
    } catch (e) {
        console.error('[AI:image] pollinations failed:', e.message);
        return null;
    }
}

export function getProviderInfo() {
    const chain = buildChain();
    return {
        provider: AI_PROVIDER,
        key: AI_API_KEY,
        url: AI_URL,
        models: AI_MODELS,
        chain: chain.map(p => p.name),
    };
}

export { pushTurn, clearMemory };