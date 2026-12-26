import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import config from '../../config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default {
    command: 'ownermenu',
    aliases: ['ownercmds', 'ownercommands'],
    category: 'general',
    description: 'Show the owner commands menu',
    usage: '.ownermenu',
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        try {
            const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.js')).sort();
            const names = [];
            for (const file of files) {
                if (file === 'ownermenu.js' || file === 'settingsManager.js') continue;
                try {
                    const src = fs.readFileSync(path.join(__dirname, file), 'utf8');
                    const m = src.match(/command:\s*['"]([^'"]+)['"]/);
                    if (m) names.push(m[1]);
                }
                catch { /* skip */ }
            }
            const prefix = (context.config?.prefixes?.[0]) || '.';
            const body = names.map(n => `▸ ${prefix}${n}`).join('\n');
            await sock.sendMessage(chatId, {
                text: `╭❖✦〔 ᴏᴡɴᴇʀ ᴍᴇɴᴜ 〕✦❖\n▸ Bot: ${config.botName}\n▸ Prefix: ${prefix}\n▸ Commands: ${names.length}\n▸ \n${body}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`
            }, { quoted: message });
        }
        catch (error) {
            await sock.sendMessage(chatId, { text: `❌ Owner menu failed: ${error.message}` }, { quoted: message });
        }
    }
};
