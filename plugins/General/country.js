import axios from 'axios';
import config from '../../config.js';
const box = (title, body) => `╭❖✦〔 ${title} 〕✦❖\n${String(body).split('\n').map(l => `▸ ${l}`).join('\n')}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
export default {
    command: 'country', aliases: ['countryinfo', 'nation'], category: 'general',
    description: 'Get information about a country', usage: '.country Kenya',
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        const query = args.join(' ').trim();
        if (!query) return await sock.sendMessage(chatId, { text: box('COUNTRY', 'Usage: .country Kenya') }, { quoted: message });
        try {
            const res = await axios.get(`https://restcountries.com/v3.1/name/${encodeURIComponent(query)}?fullText=true`, { timeout: 8000 });
            const c = res.data?.[0];
            if (!c) throw new Error('not found');
            const name = c.name?.common || query;
            const official = c.name?.official || '';
            const capital = (c.capital || ['?'])[0];
            const region = c.region || '?';
            const sub = c.subregion || '';
            const pop = (c.population || 0).toLocaleString();
            const currencies = Object.values(c.currencies || {}).map(cu => `${cu.name} (${cu.symbol || '?'})`).join(', ') || '?';
            const langs = Object.values(c.languages || {}).join(', ') || '?';
            const flag = c.flag || '';
            const body = `${flag} ${name}\n📋 Official: ${official}\n🏙️ Capital: ${capital}\n🌍 Region: ${region}${sub ? ' / ' + sub : ''}\n👥 Population: ${pop}\n💰 Currency: ${currencies}\n🗣️ Language(s): ${langs}`;
            await sock.sendMessage(chatId, { text: box('COUNTRY INFO', body) }, { quoted: message });
        } catch {
            await sock.sendMessage(chatId, { text: box('COUNTRY', 'Country not found.') }, { quoted: message });
        }
    }
};
