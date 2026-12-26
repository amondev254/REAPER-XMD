import { fakeSender } from '../../lib/messageConfig.js';
import config from '../../config.js';
import { fetchVnum, friendlyError, extractList, normalizeCountry } from '../../lib/vnum.js';

export default {
    command: 'vnum',
    aliases: ['vnumcountries', 'numbers'],
    category: 'utility',
    description: 'List countries with available virtual numbers',
    usage: '.vnum',
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId } = context;
        const botName = config.botName || '★彡 [ ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻 ] 彡★';

        let json;
        try {
            json = await fetchVnum('sms24-countries');
        } catch (err) {
            await sock.sendMessage(chatId, {
                text: friendlyError(err)
            }, { quoted: fakeSender });
            return;
        }

        const rawList = extractList(json, ['data', 'countries', 'result', 'data.countries']);
        const countries = rawList.map(normalizeCountry).filter(c => c.code);

        if (!countries.length) {
            await sock.sendMessage(chatId, {
                text: '⚠️ No countries returned by sms24 right now. Try again later.'
            }, { quoted: fakeSender });
            return;
        }

        const top = countries.slice(0, 60);
        const lines = top.map((c, i) =>
            `${String(i + 1).padStart(2, ' ')}. ${c.flag ? c.flag + ' ' : ''}${c.name} — \`${c.code}\``
        );

        const more = countries.length > top.length
            ? `\n…and ${countries.length - top.length} more.`
            : '';

        const text = `╭━━━ ⟮ 📞 ${botName} ⟯━━━━━━┈⊷
┃│ *VIRTUAL NUMBER COUNTRIES*
┃│
┃│ Total: ${countries.length}
┃│
${lines.map(line => `┃│ ${line}`).join('\n')}${more ? `\n┃│ ${more}` : ''}
┃│
┃│ *Next:*
┃│ .vnumget <country-code>
┃│ Example: .vnumget ${top[0]?.code || 'us'}
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`;

        await sock.sendMessage(chatId, {
            text: text
        }, { quoted: fakeSender });
    }
};