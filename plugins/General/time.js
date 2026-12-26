import { fakeSender } from '../../lib/messageConfig.js';
import config from '../../config.js';

export default {
    command: 'time',
    aliases: ['timezone', 'tz'],
    category: 'general',
    description: 'Show current time in any timezone',
    usage: '.time [IANA TZ]',
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId } = context;
        const botName = config.botName || '★彡 [ ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻 ] 彡★';
        const tz = args[0] || 'UTC';

        try {
            const now = new Date();
            
            // Get current time in the specified timezone
            const timeStr = now.toLocaleString('en-GB', { 
                timeZone: tz, 
                hour12: false,
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            });

            // Get timezone offset
            const offset = now.toLocaleString('en-GB', {
                timeZone: tz,
                timeZoneName: 'shortOffset'
            }).split(' ').pop() || '';

            // Get the actual timezone abbreviation
            const tzName = now.toLocaleString('en-GB', {
                timeZone: tz,
                timeZoneName: 'short'
            }).split(' ').pop() || tz;

            await sock.sendMessage(chatId, {
                text: `╭━━━ ⟮ 🕐 ${botName} ⟯━━━━━━┈⊷
┃│ *TIME ZONE: ${tz}*
┃│
┃│ 🕐 ${timeStr}
┃│ 📍 ${tzName} ${offset}
┃│
┃│ *Timezone info:*
┃│ ▸ ${tz}
┃│ ▸ ${tzName} (${offset || 'UTC'})
┃│
┃│ *Examples:*
┃│ .time Africa/Lagos
┃│ .time America/New_York
┃│ .time Asia/Tokyo
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`
            }, { quoted: fakeSender });

        } catch (error) {
            console.error('time error:', error.message);
            await sock.sendMessage(chatId, {
                text: `╭━━━ ⟮ 🕐 ${botName} ⟯━━━━━━┈⊷
┃│ *TIME ZONE ERROR*
┃│
┃│ ❌ Unknown timezone: *${tz}*
┃│
┃│ *Valid timezones use IANA format:*
┃│ ▸ Africa/Lagos
┃│ ▸ America/New_York
┃│ ▸ Asia/Tokyo
┃│ ▸ Europe/London
┃│ ▸ UTC
┃│
┃│ *Usage:*
┃│ .time <timezone>
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`
            }, { quoted: fakeSender });
        }
    }
};