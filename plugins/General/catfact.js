import axios from 'axios';
import config from '../../config.js';
const box = (title, body) => `╭❖✦〔 ${title} 〕✦❖\n▸\n▸ ${body}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
export default {
    command: 'catfact', aliases: ['catfacts', 'meowfact'], category: 'general',
    description: 'Get a random cat fact', usage: '.catfact',
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        try {
            const res = await axios.get('https://catfact.ninja/fact', { timeout: 8000 });
            const fact = res.data?.fact || "Cats are great. That's the only fact.";
            await sock.sendMessage(chatId, { text: box('CAT FACT', `🐱 ${fact}`) }, { quoted: message });
        } catch {
            await sock.sendMessage(chatId, { text: box('CAT FACT', "The cats won't talk right now. Try again.") }, { quoted: message });
        }
    }
};
