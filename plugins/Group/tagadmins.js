import config from '../../config.js';
import { resolveTargetJid } from '../../lib/lidResolver.js';
export default {
    command: 'tagadmins', aliases: ['tagadminto', 'pingadmins', 'calladmins'], category: 'group',
    description: 'Mention all admins in the group', usage: '.tagadmins [message]', groupOnly: true,
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        try {
            const meta = await sock.groupMetadata(chatId);
            const participants = meta.participants || [];
            const resolveP = (p) => {
                if (p.pn) return String(p.pn).replace(/\D/g, '') + '@s.whatsapp.net';
                const base = p.jid || p.id || '';
                if (base && !base.endsWith('@lid')) return base.split(':')[0].split('@')[0].replace(/\D/g, '') + '@s.whatsapp.net';
                return resolveTargetJid(base, participants) || base;
            };
            const mentions = [...new Set(participants.filter(p => p.admin === 'admin' || p.admin === 'superadmin').map(resolveP).filter(Boolean))];
            if (!mentions.length) return await sock.sendMessage(chatId, { text: 'No admins found.' }, { quoted: message });
            const note = args.join(' ').trim() || 'Calling all admins';
            const text = `╭❖✦〔 ᴀᴅᴍɪɴꜱ 〕✦❖\n▸ ${note}\n▸ \n` + mentions.map(m => `▸ @${m.split('@')[0]}`).join('\n') + `\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
            await sock.sendMessage(chatId, { text, mentions }, { quoted: message });
        } catch (e) {
            await sock.sendMessage(chatId, { text: `❌ Failed: ${String(e.message || e).slice(0, 80)}` }, { quoted: message });
        }
    }
};
