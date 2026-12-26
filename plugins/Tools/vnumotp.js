import { fakeSender } from '../../lib/messageConfig.js';
import config from '../../config.js';
import { fetchVnum, friendlyError, extractList, normalizeMessage, extractOtp } from '../../lib/vnum.js';

export default {
    command: 'vnumotp',
    aliases: ['otp', 'vnummsg', 'getotp', 'sms'],
    category: 'utility',
    description: 'Read SMS / OTP for a virtual number',
    usage: '.vnumotp <number>',
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId } = context;
        const botName = config.botName || '★彡 [ ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻 ] 彡★';
        const raw = args.join(' ').trim();

        if (!raw) {
            await sock.sendMessage(chatId, {
                text: `╭━━━ ⟮ 📞 ${botName} ⟯━━━━━━┈⊷
┃│ *READ SMS / OTP*
┃│
┃│ *Usage:*
┃│ .vnumotp <number>
┃│
┃│ *Example:*
┃│ .vnumotp 1234567890
┃│
┃│ *Run .vnumget to find numbers first.*
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`
            }, { quoted: fakeSender });
            return;
        }

        // Strip +, spaces, dashes, parens
        const number = raw.replace(/[^\d]/g, '');
        if (number.length < 6) {
            await sock.sendMessage(chatId, {
                text: '⚠️ That doesn\'t look like a phone number. Try a full number from *.vnumget*.'
            }, { quoted: fakeSender });
            return;
        }

        let json;
        try {
            json = await fetchVnum('sms24-messages', { number });
        } catch (err) {
            await sock.sendMessage(chatId, {
                text: friendlyError(err)
            }, { quoted: fakeSender });
            return;
        }

        const list = extractList(json, ['data', 'messages', 'result', 'data.messages'])
            .map(normalizeMessage);

        if (!list.length) {
            await sock.sendMessage(chatId, {
                text: `📭 No messages yet for \`${number}\`.\n\nTrigger the OTP on the target site, then run *.vnumotp ${number}* again in ~30s.`
            }, { quoted: fakeSender });
            return;
        }

        const top = list.slice(0, 10);
        const blocks = top.map((m, i) => {
            const otp = m.otp || extractOtp(m.text);
            const header = `*${i + 1}.* ${m.from ? `*${m.from}*` : '_unknown sender_'}${m.time ? `  · ${m.time}` : ''}`;
            const otpLine = otp ? `\n🔑 *OTP: ${otp}*` : '';
            const body = m.text ? `\n${m.text}` : '';
            return header + otpLine + body;
        });

        const text = `╭━━━ ⟮ 📞 ${botName} ⟯━━━━━━┈⊷
┃│ *MESSAGES FOR \`${number}\`*
┃│
┃│ Total: ${list.length}
┃│
${blocks.map(block => `┃│ ${block}`).join('\n┃│\n')}
┃│
┃│ *Tip:* re-run .vnumotp ${number} to refresh.
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`;

        await sock.sendMessage(chatId, {
            text: text
        }, { quoted: fakeSender });
    }
};