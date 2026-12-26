import { fakeSender } from '../../lib/messageConfig.js';
import config from '../../config.js';
import database from '../../lib/database.js';

export default {
    command: 'antisticker',
    aliases: ['nosticker', 'stickerblock', 'blocksticker'],
    category: 'moderation',
    description: 'Auto-delete all stickers in the group when enabled',
    usage: '.antisticker',
    groupOnly: true,
    adminOnly: true,
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId } = context;
        const botName = config.botName || '★彡 [ ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻 ] 彡★';

        try {
            const grp = database.getGroup(chatId);
            const current = !!grp.antisticker;
            const next = !current;
            
            database.setGroup(chatId, 'antisticker', next);

            const status = next ? 'ON' : 'OFF';
            const emoji = next ? '✅' : '🔴';
            const description = next 
                ? 'All stickers sent in this group will now be auto-deleted. Admins and the bot owner are exempt.'
                : 'Stickers are allowed again.';

            const text = `╭━━━ ⟮ 🩷 ${botName} ⟯━━━━━━┈⊷
┃│ *ANTI-STICKER*
┃│
┃│ ${emoji} Status: *${status}*
┃│
┃│ ${description}
┃│
┃│ ${next ? '🛡️ Sticker protection is now active.' : '🔓 Sticker protection is now inactive.'}
┃│
┃│ *Note:* This blocks ALL stickers.
┃│ Use .mutesticker to block specific stickers.
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`;

            await sock.sendMessage(chatId, {
                text: text
            }, { quoted: fakeSender });

            // Send reaction
            await sock.sendMessage(chatId, { 
                react: { text: next ? '✅' : '🔴', key: message.key } 
            }).catch(() => {});

        } catch (error) {
            console.error('AntiSticker error:', error);
            await sock.sendMessage(chatId, {
                text: `❌ Failed to toggle anti-sticker.\n\nError: ${error.message || 'Unknown error'}`
            }, { quoted: fakeSender });
        }
    }
};