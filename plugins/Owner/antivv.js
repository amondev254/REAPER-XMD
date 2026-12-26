import config from '../../config.js';
import { getSetting, setSetting } from '../../lib/settingsStore.js';

const ON = new Set(['on', 'enable', 'enabled', 'activate', 'activated', 'true', '1', 'yes', 'start']);
const OFF = new Set(['off', 'disable', 'disabled', 'deactivate', 'deactivated', 'false', '0', 'no', 'stop']);

function isEnabled(raw) {
    if (raw && typeof raw === 'object') return !!raw.enabled;
    if (typeof raw === 'string') return ON.has(raw.toLowerCase());
    return !!raw;
}

function box(title, body) {
    const lines = String(body).split('\n').map(l => `┃ ${l}`).join('\n');
    return `╭━━━ ⟮ 👁️ ${config.botName} ⟯━━━━━━┈⊷\n┃ *${title}*\n${lines}\n╰━━━━━━━━━━━━━━━━━━┈⊷`;
}

export default {
    command: 'antiviewonce',
    aliases: ['antivv', 'autovv', 'avv'],
    category: 'owner',
    description: 'Save every view-once photo, video and voice note to the owner DM (works in DMs and groups)',
    usage: '.antiviewonce on|off',
    ownerOnly: true,
    isPrefixless: false,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const current = isEnabled(getSetting('antiviewonce', false));
        const value = (args[0] || '').toLowerCase();

        if (ON.has(value) || OFF.has(value)) {
            const next = ON.has(value);
            if (next === current) {
                return await sock.sendMessage(chatId, {
                    text: box('ANTI-VIEWONCE', `Already ${next ? 'ON ✅' : 'OFF 🔴'}.\nUsage: .antiviewonce on | .antiviewonce off`)
                }, { quoted: message });
            }
            setSetting('antiviewonce', next);
            return await sock.sendMessage(chatId, {
                text: box('ANTI-VIEWONCE', next
                    ? 'Status: ON ✅\nEvery view-once photo, video and voice note is saved from DMs and groups.\nThe bot sends it to your own DM (the linked number).'
                    : 'Status: OFF 🔴\nView-once messages will disappear as usual.')
            }, { quoted: message });
        }

        return await sock.sendMessage(chatId, {
            text: box('ANTI-VIEWONCE', `Status: ${current ? 'ON ✅' : 'OFF 🔴'}\nWorks in: DMs and groups\nTo turn ON:  .antiviewonce on\nTo turn OFF: .antiviewonce off`)
        }, { quoted: message });
    }
};
