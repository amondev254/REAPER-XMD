import config from '../../config.js';
import { setAfk, removeAfk, isAfk, handleAfk } from '../../lib/afk.js';
import { cleanJid } from '../../lib/isOwner.js';

const footer = () => `╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;

export default {
    command: 'afk',
    aliases: ['away', 'brb'],
    category: 'general',
    description: 'Set yourself as AFK. The bot tells people who mention you.',
    usage: '.afk [reason]',
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const senderId = context.senderId || message.key.participant || message.key.remoteJid;
        const senderNum = cleanJid(senderId);
        const reason = args.join(' ').trim() || 'no reason given';
        try {
            if (isAfk(senderNum)) {
                removeAfk(senderNum);
                return await sock.sendMessage(chatId, {
                    text: `╭❖✦〔 ᴀꜰᴋ 〕✦❖\n▸ AFK removed. Welcome back, @${senderNum}.\n${footer()}`,
                    mentions: [senderId]
                }, { quoted: message });
            }
            setAfk(senderNum, reason);
            await sock.sendMessage(chatId, {
                text: `╭❖✦〔 ᴀꜰᴋ ꜱᴇᴛ 〕✦❖\n▸ @${senderNum} went AFK.\n▸ Reason: ${reason}\n${footer()}`,
                mentions: [senderId]
            }, { quoted: message });
        }
        catch (error) {
            await sock.sendMessage(chatId, { text: `❌ AFK failed: ${error.message}` }, { quoted: message });
        }
    }
};
