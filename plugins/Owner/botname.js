import config from '../../config.js';
import { setSetting } from '../../lib/settingsStore.js';

export default {
    command: 'setbotname',
    aliases: ['botname', 'changebotname'],
    category: 'owner',
    description: 'Change the bot name (saved and kept after restart)',
    usage: '.setbotname New Bot Name Here',
    ownerOnly: true,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;

        if (!args.length) {
            return sock.sendMessage(chatId, {
                text: `🤖 *Current Bot Name:* ${config.botName}\n\n📌 *Usage:* .setbotname Your New Bot Name`
            }, { quoted: message });
        }

        const newBotName = args.join(' ').trim();
        if (newBotName.length < 2) {
            return sock.sendMessage(chatId, {
                text: '❌ Bot name must be at least 2 characters long!'
            }, { quoted: message });
        }

        const oldBotName = config.botName;

        // Save to data/settings.json so it stays after restart
        setSetting('botName', newBotName);
        config.botName = newBotName;
        if (global.botName) global.botName = newBotName;
        if (global.botname) global.botname = newBotName;
        if (global.config) global.config.botName = newBotName;

        const now = new Date().toLocaleTimeString();
        await sock.sendMessage(chatId, {
            text: `✅ *Bot Name Updated!*\n\n` +
                `📛 *Old Name:* ${oldBotName}\n` +
                `🆕 *New Name:* ${newBotName}\n` +
                `⏰ *Updated at:* ${now}\n\n` +
                `💾 Saved. The name stays after a restart.`
        }, { quoted: message });
    }
};
