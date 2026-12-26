import store from '../../lib/lightweight_store.js';
import { fakeSender } from '../../lib/messageConfig.js';
import config from '../../config.js';

async function modeCommand(sock, message, args, context) {
    const { chatId, channelInfo, senderIsOwnerOrSudo, isOwnerOrSudoCheck } = context;

    const isOwner = message.key.fromMe || senderIsOwnerOrSudo || isOwnerOrSudoCheck;
    if (!isOwner) {
        return await sock.sendMessage(chatId, {
            text: '❌ Only the owner can change bot mode!',
            ...channelInfo
        }, { quoted: fakeSender });
    }

    const mode = args[0]?.toLowerCase();
    const currentMode = (await store.getBotMode()) || 'public';
    const validModes = ['public', 'private', 'groups', 'inbox', 'self'];

    if (!mode || mode === 'status') {
        const modes = {
            public: '🌍 Everyone can use',
            private: '🔒 Owner only',
            groups: '👥 Groups only',
            inbox: '💬 Private chats only',
            self: '👤 Owner only'
        };

        let text = `╭━━━ ⟮ ${config.botName || 'REAPER-XMD'} ⟯━━━━━━┈⊷\n`;
        text += `┃│ 📊 *Current Mode: ${currentMode.toUpperCase()}*\n`;
        text += `┃│\n`;
        text += `┃│ *Available modes:*\n`;

        for (const [key, value] of Object.entries(modes)) {
            const check = key === currentMode ? '✅ ' : '   ';
            text += `┃│ ${check}${value} (\`${key}\`)\n`;
        }

        text += `┃│\n`;
        text += `┃│ *Usage:* ${config.prefixes[0] || '.'}mode <mode>\n`;
        text += `╰━━━━━━━━━━━━━━━━━━┈⊷`;

        return await sock.sendMessage(chatId, {
            text: text,
            ...channelInfo
        }, { quoted: fakeSender });
    }

    if (!validModes.includes(mode)) {
        return await sock.sendMessage(chatId, {
            text: `❌ Invalid mode. Use: ${validModes.join(', ')}`,
            ...channelInfo
        }, { quoted: fakeSender });
    }

    // Saved to data/settings.json, so the mode stays after restart
    await store.setBotMode(mode);
    config.commandMode = mode;

    const messages = {
        public: '🌍 Bot is now public - everyone can use it',
        private: '🔒 Bot is now private - owner only',
        groups: '👥 Bot now works only in groups',
        inbox: '💬 Bot now works only in private chats',
        self: '👤 Bot is now restricted to owner only'
    };

    await sock.sendMessage(chatId, {
        text: `✅ ${messages[mode]}\n\n💾 Saved. This mode stays after a restart.`,
        ...channelInfo
    }, { quoted: fakeSender });
}

export default {
    command: 'mode',
    aliases: ['botmode'],
    category: 'owner',
    description: 'Change bot access mode (saved after restart)',
    usage: '.mode [public|private|groups|inbox|self]',
    ownerOnly: true,
    isPrefixless: false,
    handler: modeCommand
};
