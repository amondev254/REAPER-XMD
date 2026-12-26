import config from '../../config.js';
import { getSetting, setSetting } from '../../lib/settingsStore.js';
const box = (msg) => `╭❖✦〔 ꜱᴇᴛ ᴡᴀʀɴ ʟɪᴍɪᴛ 〕✦❖\n▸ ${msg}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
export default {
    command: 'setwarncount', aliases: ['warnlimit'], category: 'admin',
    description: 'Set how many warnings kick a member (1-10)', usage: '.setwarncount <number>', groupOnly: true, adminOnly: true,
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        const current = Number(getSetting(`warnLimit:${chatId}`, 3)) || 3;
        const raw = args.join('').replace(/[^0-9]/g, '');
        if (!raw) return await sock.sendMessage(chatId, { text: box(`Current limit: ${current}\nUsage: .setwarncount <1-10>`) }, { quoted: message });
        const n = parseInt(raw, 10);
        if (isNaN(n) || n < 1 || n > 10) return await sock.sendMessage(chatId, { text: box('Limit must be between 1 and 10.') }, { quoted: message });
        setSetting(`warnLimit:${chatId}`, n);
        await sock.sendMessage(chatId, { text: box(`Warn limit set to ${n}. A member is kicked after ${n} warnings.`) }, { quoted: message });
    }
};
