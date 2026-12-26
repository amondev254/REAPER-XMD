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
    command: 'demoteall', aliases: ['dall'], category: 'admin',
    description: 'Demote all admins (keeps superadmins and the bot)', usage: '.demoteall', groupOnly: true, adminOnly: true,
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        try {
            const meta = await sock.groupMetadata(chatId);
            const participants = meta.participants || [];
            const botNum = (sock.user?.id || '').split(':')[0].split('@')[0].replace(/\D/g, '');
            const jids = participants.filter(p => {
                if (p.admin !== 'admin') return false;
                const n = p.pn ? String(p.pn).replace(/\D/g, '') : (p.jid || p.id || '').split(':')[0].split('@')[0].replace(/\D/g, '');
                return n !== botNum;
            }).map(p => resolveP(p, participants)).filter(Boolean);
            if (!jids.length) return await sock.sendMessage(chatId, { text: box('DEMOTEALL', 'No admins to demote.') }, { quoted: message });
            await sock.sendMessage(chatId, { text: box('DEMOTEALL', `Demoting ${jids.length} admin(s)...`) }, { quoted: message });
            let demoted = 0;
            for (let i = 0; i < jids.length; i += 5) {
                const batch = jids.slice(i, i + 5);
                try { await sock.groupParticipantsUpdate(chatId, batch, 'demote'); demoted += batch.length; } catch { /* keep going */ }
                if (i + 5 < jids.length) await new Promise(r => setTimeout(r, 1200));
            }
            await sock.sendMessage(chatId, { text: box('DEMOTEALL', `Done. ${demoted} admin(s) demoted.`) });
        } catch (e) {
            await sock.sendMessage(chatId, { text: box('ERROR', `Failed: ${String(e.message || e).slice(0, 80)}`) }, { quoted: message });
        }
    }
};
