import config from '../../config.js';
const box = (title, body) => `╭❖✦〔 ${title} 〕✦❖\n▸ ${body}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
export default {
    command: 'base64decode', aliases: ['unbase64', 'debase64', 'frombase64', 'decode64', 'b64decode'], category: 'tools',
    description: 'Decode Base64 text back to plain text', usage: '.unbase64 SGVsbG8=',
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        let input = args.join(' ').trim();
        if (!input) {
            const ci = message.message?.extendedTextMessage?.contextInfo || message.message?.imageMessage?.contextInfo || {};
            input = (ci.quotedMessage?.conversation || ci.quotedMessage?.extendedTextMessage?.text || '').trim();
        }
        if (!input) return await sock.sendMessage(chatId, { text: box('BASE64 DECODE', 'Give me Base64 text.\nUsage: .unbase64 SGVsbG8gV29ybGQ=') }, { quoted: message });
        try {
            const buf = Buffer.from(input.replace(/\s/g, ''), 'base64');
            const decoded = buf.toString('utf8');
            if (!decoded || !decoded.trim()) throw new Error('empty');
            await sock.sendMessage(chatId, { text: box('BASE64 DECODE', `✅ ${decoded}`) }, { quoted: message });
        } catch {
            await sock.sendMessage(chatId, { text: box('BASE64 DECODE', "That's not valid Base64.") }, { quoted: message });
        }
    }
};
