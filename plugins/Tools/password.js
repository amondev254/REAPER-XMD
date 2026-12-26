import config from '../../config.js';
const box = (title, body) => `╭❖✦〔 ${title} 〕✦❖\n${String(body).split('\n').map(l => `▸ ${l}`).join('\n')}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
export default {
    command: 'password', aliases: ['genpass', 'passgen', 'strongpass'], category: 'tools',
    description: 'Generate a strong random password', usage: '.password [length 8-64]',
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        const len = Math.min(Math.max(parseInt(args[0] || '16', 10) || 16, 8), 64);
        const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=[]{}|;:,.<>?';
        let pass = '';
        for (let i = 0; i < len; i++) pass += chars[Math.floor(Math.random() * chars.length)];
        await sock.sendMessage(chatId, { text: box('PASSWORD GEN', `🔐 Length: ${len} chars\n\n${pass}\n\nSave it.`) }, { quoted: message });
    }
};
