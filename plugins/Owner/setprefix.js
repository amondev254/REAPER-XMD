import config from '../../config.js';
import { setSetting, parsePrefixes } from '../../lib/settingsStore.js';

export default {
    command: 'setprefix',
    aliases: ['changeprefix', 'prefix'],
    category: 'owner',
    description: 'Set command prefixes. Saved in data/settings.json and kept after restart',
    usage: '.setprefix .,!,/  |  .setprefix none',
    ownerOnly: true,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const current = config.prefixes?.length ? config.prefixes.join(', ') : 'none (no prefix)';

        if (!args.length) {
            return sock.sendMessage(chatId, {
                text: `🔧 *Current Prefixes:* ${current}\n\n📌 *Usage:*\n• ${config.prefix || '.'}setprefix .,!,/ — set one or more prefixes\n• ${config.prefix || '.'}setprefix none — commands work without a prefix\n\n✅ Saved settings stay after a restart.`
            }, { quoted: message });
        }

        const raw = args.join(' ').trim();
        let newPrefixes;
        if (/^(none|noprefix|no)$/i.test(raw)) {
            newPrefixes = [];
        }
        else {
            newPrefixes = parsePrefixes(raw);
            if (!newPrefixes || newPrefixes.length === 0) {
                return sock.sendMessage(chatId, {
                    text: '❌ Invalid format. Use: .setprefix .,!,/  or  .setprefix none'
                }, { quoted: message });
            }
        }

        const old = current;
        setSetting('prefixes', newPrefixes);
        config.prefixes = newPrefixes;
        config.prefix = newPrefixes[0] || '';

        await sock.sendMessage(chatId, {
            text: `✅ *Prefixes Updated*\n\nOld: ${old}\nNew: ${newPrefixes.length ? newPrefixes.join(', ') : 'none (no prefix)'}\n\n💾 Saved. They stay after a restart.`
        }, { quoted: message });
    }
};
