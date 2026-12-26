import config from '../../config.js';
const box = (title, body) => `╭❖✦〔 ${title} 〕✦❖\n▸ ${body}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
const EMO = ['🍒', '🍋', '🍇', '💎', '🔔', '7️⃣'];
export default {
    command: 'slots', aliases: ['slot', 'spin'], category: 'games',
    description: 'Spin the slot machine', usage: '.slots',
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        const r = () => EMO[Math.floor(Math.random() * EMO.length)];
        const a = r(), b = r(), c = r();
        const win = a === b && b === c;
        const pair = !win && (a === b || b === c || a === c);
        const line = win ? '🎉 JACKPOT! All three match!' : pair ? '😮 Two match! Small win.' : '😅 No match. Try again.';
        await sock.sendMessage(chatId, { text: box('SLOTS', `[ ${a} | ${b} | ${c} ]\n${line}`) }, { quoted: message });
    }
};
