import config from '../../config.js';
const box = (title, body) => `╭❖✦〔 ${title} 〕✦❖\n▸ ${body}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
export default {
    command: 'age', aliases: ['calculateage'], category: 'tools',
    description: 'Calculate age from a date. Use YYYY-MM-DD', usage: '.age 2000-01-01',
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        const raw = args.join(' ').trim();
        const m = raw.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
        if (!m) return await sock.sendMessage(chatId, { text: box('AGE', 'Usage: .age 2000-01-01 (YYYY-MM-DD)') }, { quoted: message });
        const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
        const dob = new Date(Date.UTC(y, mo - 1, d));
        if (dob.getUTCFullYear() !== y || dob.getUTCMonth() !== mo - 1 || dob.getUTCDate() !== d) {
            return await sock.sendMessage(chatId, { text: box('AGE', 'That date is not valid.') }, { quoted: message });
        }
        const now = new Date();
        if (dob > now) return await sock.sendMessage(chatId, { text: box('AGE', 'That date is in the future.') }, { quoted: message });
        let years = now.getUTCFullYear() - y;
        let months = now.getUTCMonth() - (mo - 1);
        let days = now.getUTCDate() - d;
        if (days < 0) { months--; days += new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0)).getUTCDate(); }
        if (months < 0) { years--; months += 12; }
        const totalDays = Math.floor((now - dob) / 86400000);
        await sock.sendMessage(chatId, { text: box('AGE', `${raw}\n🎂 ${years} years, ${months} months, ${days} days\n📅 ${totalDays.toLocaleString()} days old`) }, { quoted: message });
    }
};
