import config from '../../config.js';
const box = (title, body) => `╭❖✦〔 ${title} 〕✦❖\n▸ ${body}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
const games = (globalThis.__reaperGuessGames ||= new Map());
export default {
    command: 'guess', aliases: ['guessnumber', 'numbergame'], category: 'games',
    description: 'Play a number guessing game. The bot picks 1-100.', usage: '.guess start | .guess <number>',
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        const senderId = context.senderId || chatId;
        const key = `${chatId}:${senderId}`;
        const arg = (args[0] || '').toLowerCase();
        if (arg === 'start' || arg === 'new' || !arg) {
            games.set(key, { number: Math.floor(Math.random() * 100) + 1, tries: 0 });
            return await sock.sendMessage(chatId, { text: box('GUESS', 'I picked a number from 1 to 100.\nSend .guess <number> to try.') }, { quoted: message });
        }
        const game = games.get(key);
        if (!game) return await sock.sendMessage(chatId, { text: box('GUESS', 'No game running. Start with .guess start') }, { quoted: message });
        const n = parseInt(arg.replace(/\D/g, ''), 10);
        if (isNaN(n)) return await sock.sendMessage(chatId, { text: box('GUESS', 'Send a number from 1 to 100.') }, { quoted: message });
        game.tries++;
        if (n === game.number) {
            games.delete(key);
            return await sock.sendMessage(chatId, { text: box('GUESS', `🎉 Correct! The number was ${n}.\nYou got it in ${game.tries} tr${game.tries === 1 ? 'y' : 'ies'}.`) }, { quoted: message });
        }
        const hint = n < game.number ? '📈 Higher' : '📉 Lower';
        await sock.sendMessage(chatId, { text: box('GUESS', `${hint}\nTry ${game.tries} of 10.`) }, { quoted: message });
    }
};
