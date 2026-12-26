import axios from 'axios';
import config from '../../config.js';
const box = (title, body) => `╭❖✦〔 ${title} 〕✦❖\n▸\n▸ ${body}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
export default {
    command: 'advice', aliases: ['tip', 'lifetip', 'suggest'], category: 'general',
    description: 'Get a random piece of life advice', usage: '.advice',
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        try {
            const res = await axios.get('https://api.adviceslip.com/advice', { timeout: 8000 });
            const advice = res.data?.slip?.advice || 'Stay calm and try again.';
            await sock.sendMessage(chatId, { text: box('ADVICE', `💡 ${advice}`) }, { quoted: message });
        } catch {
            await sock.sendMessage(chatId, { text: box('ADVICE', 'My advice? Try again later.') }, { quoted: message });
        }
    }
};
