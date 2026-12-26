import config from '../../config.js';
import { getSetting, setSetting } from '../../lib/settingsStore.js';
const key = (chatId) => `rules:${chatId}`;
const box = (title, body) => `╭❖✦〔 ${title} 〕✦❖\n${String(body).split('\n').map(l => `▸ ${l}`).join('\n')}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
export default {
    command: 'rules', aliases: ['grouprules', 'rule'], category: 'group',
    description: 'Set, add, show or clear group rules', usage: '.rules set|add|reset|show', groupOnly: true,
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        const raw = args.join(' ').trim();
        const action = (args[0] || '').toLowerCase();
        const rest = raw.replace(/^\S+\s*/, '').trim();
        const current = getSetting(key(chatId), '') || '';
        if (action === 'set') {
            if (!rest) return await sock.sendMessage(chatId, { text: box('RULES', 'Usage: .rules set <rules>') }, { quoted: message });
            setSetting(key(chatId), rest.slice(0, 1500));
            return await sock.sendMessage(chatId, { text: box('RULES', 'Group rules saved.') }, { quoted: message });
        }
        if (action === 'add') {
            if (!rest) return await sock.sendMessage(chatId, { text: box('RULES', 'Usage: .rules add <rule>') }, { quoted: message });
            setSetting(key(chatId), (current ? `${current}\n${rest}` : rest).slice(0, 1500));
            return await sock.sendMessage(chatId, { text: box('RULES', 'Rule added.') }, { quoted: message });
        }
        if (['reset', 'clear', 'off', 'delete', 'remove'].includes(action)) {
            setSetting(key(chatId), '');
            return await sock.sendMessage(chatId, { text: box('RULES', 'Group rules cleared.') }, { quoted: message });
        }
        if (!current) return await sock.sendMessage(chatId, { text: box('RULES', 'No rules set for this group.\nUsage: .rules set <rules>') }, { quoted: message });
        return await sock.sendMessage(chatId, { text: box('GROUP RULES', current) }, { quoted: message });
    }
};
