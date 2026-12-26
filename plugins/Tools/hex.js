import config from '../../config.js';
const box = (title, body) => `╭❖✦〔 ${title} 〕✦❖\n▸ ${body}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
const toHex = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0').toUpperCase();
export default {
    command: 'hex', aliases: ['color', 'colorconvert', 'rgb', 'colorcode', 'hexcolor'], category: 'tools',
    description: 'Convert colour codes between HEX and RGB', usage: '.hex #ff8800 or .hex 255,136,0',
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        const raw = args.join(' ').trim();
        if (!raw) return await sock.sendMessage(chatId, { text: box('HEX / RGB', 'Usage: .hex #ff8800\nOr: .hex 255,136,0') }, { quoted: message });
        let r, g, b, hex;
        if (/^#?[0-9a-f]{3}$/i.test(raw)) {
            const h = raw.replace('#', '');
            r = parseInt(h[0] + h[0], 16); g = parseInt(h[1] + h[1], 16); b = parseInt(h[2] + h[2], 16);
            hex = '#' + h.split('').map(c => c + c).join('').toUpperCase();
        } else if (/^#?[0-9a-f]{6}$/i.test(raw)) {
            const h = raw.replace('#', '');
            r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16);
            hex = '#' + h.toUpperCase();
        } else if (/^\d{1,3}\s*[,\s]\s*\d{1,3}\s*[,\s]\s*\d{1,3}$/.test(raw)) {
            const p = raw.split(/[,\s]+/).map(Number);
            r = p[0]; g = p[1]; b = p[2];
            if ([r, g, b].some(x => x < 0 || x > 255)) return await sock.sendMessage(chatId, { text: box('HEX / RGB', 'RGB values must be 0 to 255.') }, { quoted: message });
            hex = '#' + toHex(r) + toHex(g) + toHex(b);
        } else {
            return await sock.sendMessage(chatId, { text: box('HEX / RGB', 'Bad colour code.\nExample: .hex #ff8800') }, { quoted: message });
        }
        await sock.sendMessage(chatId, { text: box('HEX / RGB', `HEX: ${hex}\nRGB: ${r}, ${g}, ${b}\nrgb(${r}, ${g}, ${b})`) }, { quoted: message });
    }
};
