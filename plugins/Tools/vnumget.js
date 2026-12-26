import { fakeSender } from '../../lib/messageConfig.js';
import config from '../../config.js';
import { fetchVnum, friendlyError, extractList, normalizeNumber } from '../../lib/vnum.js';

export default {
    command: 'vnumget',
    aliases: ['vnumlist', 'getnumber'],
    category: 'utility',
    description: 'Get virtual numbers for a country',
    usage: '.vnumget <country-code>',
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId } = context;
        const botName = config.botName || '★彡 [ ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻 ] 彡★';
        const country = (args[0] || '').trim().toLowerCase();

        if (!country) {
            await sock.sendMessage(chatId, {
                text: `╭━━━ ⟮ 📞 ${botName} ⟯━━━━━━┈⊷
┃│ *GET VIRTUAL NUMBERS*
┃│
┃│ *Usage:*
┃│ .vnumget <country-code>
┃│
┃│ *Example:*
┃│ .vnumget us
┃│ .vnumget uk
┃│
┃│ *Run .vnum to see all countries.*
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`
            }, { quoted: fakeSender });
            return;
        }

        if (!/^[a-z]{2,}$/i.test(country)) {
            await sock.sendMessage(chatId, {
                text: '⚠️ Country code should be letters only (e.g. `us`, `uk`, `ru`).'
            }, { quoted: fakeSender });
            return;
        }

        let json;
        try {
            json = await fetchVnum('sms24-numbers', { country });
        } catch (err) {
            await sock.sendMessage(chatId, {
                text: friendlyError(err)
            }, { quoted: fakeSender });
            return;
        }

        const list = extractList(json, ['data', 'numbers', 'result', 'data.numbers'])
            .map(normalizeNumber)
            .filter(n => n.number);

        if (!list.length) {
            await sock.sendMessage(chatId, {
                text: `⚠️ No numbers available for *${country.toUpperCase()}* right now. Try another country with *.vnum*.`
            }, { quoted: fakeSender });
            return;
        }

        const top = list.slice(0, 15);
        const lines = top.map((n, i) => {
            const tag = n.service ? `  _(${n.service})_` : '';
            const upd = n.updated ? `  · ${n.updated}` : '';
            return `${String(i + 1).padStart(2, ' ')}. \`${n.number}\`${tag}${upd}`;
        });

        const more = list.length > top.length ? `\n…and ${list.length - top.length} more.` : '';
        const sample = top[0].number;

        const text = `╭━━━ ⟮ 📞 ${botName} ⟯━━━━━━┈⊷
┃│ *VIRTUAL NUMBERS — ${country.toUpperCase()}*
┃│
┃│ Total: ${list.length}
┃│
${lines.map(line => `┃│ ${line}`).join('\n')}${more ? `\n┃│ ${more}` : ''}
┃│
┃│ *Next:*
┃│ .vnumotp <number>
┃│ Example: .vnumotp ${sample}
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`;

        await sock.sendMessage(chatId, {
            text: text
        }, { quoted: fakeSender });
    }
};