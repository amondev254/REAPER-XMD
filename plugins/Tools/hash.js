import crypto from 'crypto';
import config from '../../config.js';
const box = (title, body) => `╭❖✦〔 ${title} 〕✦❖\n${String(body).split('\n').map(l => `▸ ${l}`).join('\n')}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
export default {
    command: 'hash', aliases: ['md5', 'sha256'], category: 'tools',
    description: 'Hash text (md5, sha1, sha256). Pick one or show all', usage: '.hash hello',
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        const text = args.join(' ').trim() || (message.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation || '').trim();
        if (!text) return await sock.sendMessage(chatId, { text: box('HASH', 'Usage: .hash <text>') }, { quoted: message });
        const sum = (a) => crypto.createHash(a).update(text).digest('hex');
        const body = `MD5: ${sum('md5')}\nSHA1: ${sum('sha1')}\nSHA256: ${sum('sha256')}`;
        await sock.sendMessage(chatId, { text: box('HASH', body) }, { quoted: message });
    }
};
