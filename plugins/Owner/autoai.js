import config from '../../config.js';
import { getSetting, setSetting } from '../../lib/settingsStore.js';
import { isAutoAiOn } from '../../lib/autoAI.js';

const ON = new Set(['on', 'enable', 'enabled', 'activate', 'activated', 'true', '1', 'yes', 'start']);
const OFF = new Set(['off', 'disable', 'disabled', 'deactivate', 'deactivated', 'false', '0', 'no', 'stop']);

function box(title, body) {
    const lines = String(body).split('\n').map(l => `▸ ${l}`).join('\n');
    return `╭❖✦〔 ${title} 〕✦❖\n▸\n${lines}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
}

export default {
    command: 'autoai',
    aliases: ['groqai', 'aibot', 'autogpt'],
    category: 'owner',
    description: 'Toggle Auto AI replies (all DMs, and group mentions or replies)',
    usage: '.autoai on|off',
    ownerOnly: true,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const value = (args[0] || '').toLowerCase();
        const current = isAutoAiOn();
        if (ON.has(value) || OFF.has(value)) {
            const next = ON.has(value);
            if (next === current) {
                return await sock.sendMessage(chatId, { text: box('AUTO AI', `Already ${next ? 'ON ✅' : 'OFF 🔴'}.\nUsage: .autoai on | .autoai off`) }, { quoted: message });
            }
            setSetting('autoai', next);
            return await sock.sendMessage(chatId, {
                text: box('AUTO AI', next
                    ? 'Status: ON ✅\nReplies to all DMs.\nIn groups it replies when you mention or quote the bot.\nSet GROQ_API_KEY or GEMINI_API_KEY in env for fast replies.'
                    : 'Status: OFF 🔴\nAuto AI is silent.')
            }, { quoted: message });
        }
        return await sock.sendMessage(chatId, {
            text: box('AUTO AI', `Status: ${current ? 'ON ✅' : 'OFF 🔴'}\nUsage: .autoai on | .autoai off\nProviders: ${(await import('../../lib/smartAI.js')).getProviderInfo().chain.join(', ') || 'none'}`)
        }, { quoted: message });
    }
};
