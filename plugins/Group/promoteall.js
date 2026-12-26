import config from '../../config.js';
import { resolveTargetJid } from '../../lib/lidResolver.js';
const box = (title, lines) => `╭❖✦〔 ${title} 〕✦❖\n▸\n${(Array.isArray(lines) ? lines : [lines]).map(l => `▸ ${l}`).join('\n')}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
const resolveP = (p, participants) => {
    if (p.pn) return String(p.pn).replace(/\D/g, '') + '@s.whatsapp.net';
    const base = p.jid || p.id || '';
    if (base && !base.endsWith('@lid')) return base.split(':')[0].split('@')[0].replace(/\D/g, '') + '@s.whatsapp.net';
    return resolveTargetJid(base, participants) || base;
};
export default {
    command: 'promoteall', aliases: ['pall'], category: 'admin',
    description: 'Promote all non-admin members to admin', usage: '.promoteall', groupOnly: true, adminOnly: true,
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        try {
            const meta = await sock.groupMetadata(chatId);
            const participants = meta.participants || [];
            const jids = participants.filter(p => p.admin !== 'admin' && p.admin !== 'superadmin').map(p => resolveP(p, participants)).filter(Boolean);
            if (!jids.length) return await sock.sendMessage(chatId, { text: box('PROMOTEALL', 'Everyone is already an admin.') }, { quoted: message });
            await sock.sendMessage(chatId, { text: box('PROMOTEALL', `Promoting ${jids.length} member(s)...`) }, { quoted: message });
            let promoted = 0;
            for (let i = 0; i < jids.length; i += 5) {
                const batch = jids.slice(i, i + 5);
                try { await sock.groupParticipantsUpdate(chatId, batch, 'promote'); promoted += batch.length; } catch { /* keep going */ }
                if (i + 5 < jids.length) await new Promise(r => setTimeout(r, 1200));
            }
            await sock.sendMessage(chatId, { text: box('PROMOTEALL', `Done. ${promoted} member(s) promoted to admin.`) });
        } catch (e) {
            await sock.sendMessage(chatId, { text: box('ERROR', `Failed: ${String(e.message || e).slice(0, 80)}`) }, { quoted: message });
        }
    }
};
