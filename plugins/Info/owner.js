export default {
    command: 'owner',
    aliases: ['creator'],
    category: 'info',
    description: 'Get the contact of the bot owner',
    usage: '.owner',
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        try {
            const linked = String(sock.user?.id || '254759006509').split(':')[0].split('@')[0];
            const vcard = `
BEGIN:VCARD
VERSION:3.0
FN: REAPER-XMD OWNER
TEL;waid=${linked}:${linked}
END:VCARD
      `.trim();
            await sock.sendMessage(chatId, {
                contacts: { displayName: 'Bot Owner', contacts: [{ vcard }] },
            }, { quoted: message });
        }
        catch (error) {
            console.error('Owner Command Error:', error);
            await sock.sendMessage(chatId, {
                text: '❌ Failed to fetch owner contact.'
            }, { quoted: message });
        }
    }
};