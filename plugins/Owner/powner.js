import config from '../../config.js';
import { getLinkedNumber } from '../../lib/isOwner.js';
import { resolveTargetJid } from '../../lib/lidResolver.js';
const box = (title, body) => `╭❖✦〔 ${title} 〕✦❖\n▸ ${body}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
export default {
    command: 'powner', aliases: ['promoteowner', 'makeowneradmin'], category: 'owner',
    description: 'Promote the linked owner number to group admin', usage: '.powner', groupOnly: true,
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        try {
            const ownerNum = getLinkedNumber(sock);
            if (!ownerNum) return await sock.sendMessage(chatId, { text: box('POWNER', 'Owner number is not known yet.') }, { quoted: message });
            const meta = await sock.groupMetadata(chatId);
            const participants = meta.participants || [];
            const match = participants.find(p => {
                const nums = [p.pn, p.phoneNumber, p.id, p.jid, p.lid].filter(Boolean).map(x => String(x).replace(/\D/g, ''));
                return nums.includes(ownerNum);
            });
            if (!match) return await sock.sendMessage(chatId, { text: box('POWNER', `Owner @${ownerNum} is not in this group.`) }, { quoted: message });
            if (match.admin === 'admin' || match.admin === 'superadmin') return await sock.sendMessage(chatId, { text: box('POWNER', 'Owner is already an admin.') }, { quoted: message });
            const jid = (match.id && !String(match.id).endsWith('@lid')) ? match.id : (resolveTargetJid(match.id || match.lid, participants) || match.id);
            await sock.groupParticipantsUpdate(chatId, [jid], 'promote');
            await sock.sendMessage(chatId, { text: box('POWNER', `Owner @${ownerNum} is now an admin.`), mentions: [jid] }, { quoted: message });
        } catch (e) {
            await sock.sendMessage(chatId, { text: box('POWNER', `Failed: ${String(e.message || e).slice(0, 80)}`) }, { quoted: message });
        }
    }
};
