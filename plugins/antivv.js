import { fakeSender } from '../lib/messageConfig.js';
import config from '../config.js';
import database from '../lib/database.js';

export default {
    command: 'antiviewonce',
    aliases: ['antivv', 'autovv', 'avv'],
    category: 'moderation',
    description: 'Auto-reveal view-once photos/videos sent in the group',
    usage: '.antiviewonce',
    groupOnly: true,
    adminOnly: true,
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId } = context;
        const botName = config.botName || '★彡 [ ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻 ] 彡★';

        try {
            const grp = database.getGroup(chatId);
            const current = !!grp.antiviewonce;
            const next = !current;
            
            database.setGroup(chatId, 'antiviewonce', next);

            const status = next ? 'ON' : 'OFF';
            const emoji = next ? '✅' : '🔴';
            const description = next 
                ? 'Every view-once photo, video and voice note sent here will be auto-revealed.'
                : 'View-once messages will pass through normally.';

            const text = `╭━━━ ⟮ 👁️ ${botName} ⟯━━━━━━┈⊷
┃│ *ANTI-VIEWONCE*
┃│
┃│ ${emoji} Status: *${status}*
┃│
┃│ ${description}
┃│
┃│ ${next ? '🛡️ Protection is now active.' : '🔓 Protection is now inactive.'}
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
            console.error('AntiViewOnce error:', error);
            await sock.sendMessage(chatId, {
                text: `❌ Failed to toggle anti-viewonce.\n\nError: ${error.message || 'Unknown error'}`
            }, { quoted: fakeSender });
        }
    }
};