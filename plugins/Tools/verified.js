import { fakeSender } from '../../lib/messageConfig.js';
import config from '../../config.js';

export default {
    command: 'verified',
    aliases: ['bluetick', 'verify', 'blueverified'],
    category: 'utility',
    description: 'Toggle WhatsApp Business verified blue tick on/off',
    usage: '.verified on | .verified off',
    ownerOnly: true,
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId } = context;
        const botName = config.botName || '★彡 [ ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻 ] 彡★';
        const sub = (args[0] || '').toLowerCase();

        if (sub === 'on' || sub === 'activate' || sub === 'true') {
            global.__reaperVerified = true;
            await sock.sendMessage(chatId, {
                text: `╭━━━ ⟮ ✅ ${botName} ⟯━━━━━━┈⊷
┃│ *VERIFIED BADGE*
┃│
┃│ ✅ *ACTIVATED*
┃│
┃│ Outgoing messages will include the
┃│ *verified business attributes*.
┃│
┃│ ⚠️ _Best with WhatsApp Business accounts_
┃│
┃│ Use *.verified off* to stop.
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`
            }, { quoted: fakeSender });
            return;
        }

        if (sub === 'off' || sub === 'deactivate' || sub === 'false') {
            global.__reaperVerified = false;
            await sock.sendMessage(chatId, {
                text: `╭━━━ ⟮ ✅ ${botName} ⟯━━━━━━┈⊷
┃│ *VERIFIED BADGE*
┃│
┃│ ❌ *DEACTIVATED*
┃│
┃│ Messages are back to normal.
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`
            }, { quoted: fakeSender });
            return;
        }

        // Show status
        const status = global.__reaperVerified ? '🟢 ACTIVE' : '🔴 INACTIVE';
        await sock.sendMessage(chatId, {
            text: `╭━━━ ⟮ ✅ ${botName} ⟯━━━━━━┈⊷
┃│ *VERIFIED BADGE*
┃│
┃│ Status: ${status}
┃│
┃│ *Usage:*
┃│ .verified on  — Activate
┃│ .verified off — Deactivate
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`
        }, { quoted: fakeSender });
    }
};