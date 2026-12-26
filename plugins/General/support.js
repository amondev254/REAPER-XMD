import config from '../../config.js';
export default {
    command: 'support', aliases: ['helplinks'], category: 'general',
    description: 'Show bot support and channel links', usage: '.support',
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        const text = `╭❖✦〔 ꜱᴜᴘᴘᴏʀᴛ ʟɪɴᴋꜱ 〕✦❖\n▸ Bot: ${config.botName}\n▸ Channel: ${config.channelLink || 'not set'}\n▸ Repo: https://github.com/amondev254/REAPER-XMD\n▸ Library: https://github.com/amondev254/amon-baileys\n▸ Deploy help: .deploy\n▸ Updates: .changelog\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
        await sock.sendMessage(chatId, { text }, { quoted: message });
    }
};
