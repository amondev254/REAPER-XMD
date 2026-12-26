import axios from 'axios';
import config from '../../config.js';
const box = (title, body) => `╭❖✦〔 ${title} 〕✦❖\n▸ ${body}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
export default {
    command: 'shorten', aliases: ['tinyurl', 'shorturl', 'shortlink'], category: 'tools',
    description: 'Shorten a long URL with TinyURL', usage: '.shorten https://example.com/long/link',
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        const url = args.join(' ').trim();
        if (!/^https?:\/\/\S+$/i.test(url)) return await sock.sendMessage(chatId, { text: box('SHORTEN', 'Usage: .shorten https://example.com/long/link') }, { quoted: message });
        try {
            const res = await axios.get(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`, { timeout: 10000, responseType: 'text' });
            const short = String(res.data || '').trim();
            if (!/^https?:\/\//i.test(short)) throw new Error('bad response');
            await sock.sendMessage(chatId, { text: box('SHORTEN', `🔗 ${short}`) }, { quoted: message });
        } catch {
            await sock.sendMessage(chatId, { text: box('SHORTEN', 'Could not shorten that link. Try again.') }, { quoted: message });
        }
    }
};
