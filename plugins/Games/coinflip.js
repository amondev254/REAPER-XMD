import config from '../../config.js';
const box = (title, body) => `╭❖✦〔 ${title} 〕✦❖\n▸ ${body}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
export default {
    command: 'coinflip', aliases: ['flip', 'coin', 'toss'], category: 'games',
    description: 'Flip a coin', usage: '.coinflip [heads|tails]',
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        const pick = (args[0] || '').toLowerCase();
        const result = Math.random() < 0.5 ? 'heads' : 'tails';
        const extra = ['heads', 'tails'].includes(pick) ? (pick === result ? '\n🎉 You win!' : '\n😅 You lose.') : '';
        await sock.sendMessage(chatId, { text: box('COINFLIP', `${result === 'heads' ? '🪙 Heads' : '🪙 Tails'}${extra}`) }, { quoted: message });
    }
};
