// lib/autoAI.js
// Auto AI replies like AMON-XMD: all DMs, and in groups when the bot is mentioned or quoted.
import config from '../config.js';
import { getSetting } from './settingsStore.js';
import { ask } from './smartAI.js';
import { cleanJid } from './isOwner.js';

let lastReplyAt = 0;

export function isAutoAiOn() {
    const raw = getSetting('autoai', false);
    if (raw && typeof raw === 'object') return !!raw.enabled;
    if (typeof raw === 'string') return ['true', '1', 'on', 'yes'].includes(raw.toLowerCase());
    return !!raw;
}

function box(text) {
    const body = String(text || '').trim().split('\n').map(l => `▸ ${l}`).join('\n');
    return `╭❖✦〔 ʀᴇᴀᴘᴇʀ-ᴀɪ 〕✦❖\n▸\n${body}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
}

function isBotMentioned(sock, message, text) {
    const ctx = message.message?.extendedTextMessage?.contextInfo ||
        message.message?.imageMessage?.contextInfo ||
        message.message?.videoMessage?.contextInfo || {};
    const mentioned = ctx.mentionedJid || [];
    const botPn = cleanJid(sock.user?.id || '');
    const botLid = cleanJid(sock.user?.lid || '');
    for (const j of mentioned) {
        const n = cleanJid(j);
        if (n && (n === botPn || n === botLid)) return true;
    }
    if (ctx.quotedMessage && ctx.participant) {
        const q = cleanJid(ctx.participant);
        if (q && (q === botPn || q === botLid)) return true;
    }
    const lower = String(text || '').toLowerCase();
    if (botPn && lower.includes(botPn)) return true;
    return false;
}

export async function handleAutoAI(sock, message, chatId, senderId, isGroup, text) {
    try {
        if (!isAutoAiOn()) return false;
        if (!message?.message || message.key?.fromMe) return false;
        if (!chatId || chatId === 'status@broadcast' || chatId.endsWith('@newsletter')) return false;
        const body = String(text || '').trim();
        if (!body || body.length < 2) return false;
        if (isGroup && !isBotMentioned(sock, message, body)) return false;
        const now = Date.now();
        if (now - lastReplyAt < 1500) return false;
        lastReplyAt = now;

        const userText = body.replace(/@\d+/g, '').trim();
        if (!userText) return false;
        const reply = await ask({
            key: `${chatId}:${senderId}`,
            system: `You are ${config.botName}, a friendly WhatsApp assistant. Keep answers short, clear and helpful.`,
            user: userText
        });
        if (!reply) return false;
        await sock.sendMessage(chatId, { text: box(reply) }, { quoted: message });
        return true;
    }
    catch (e) {
        console.error('[AUTOAI]', e.message);
        return false;
    }
}

export default { handleAutoAI, isAutoAiOn };
