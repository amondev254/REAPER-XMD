import config from '../../config.js';
import commandHandler from '../../lib/commandHandler.js';
import { fakeSender } from '../../lib/messageConfig.js';
import path from 'path';
import fs from 'fs';

function footer() {
    return `╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
}

function buildFull(prefix) {
    const entries = [...commandHandler.categories.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    const blocks = [];
    blocks.push(`╭❖✦〔 ꜰᴜʟʟ ᴍᴇɴᴜ 〕✦❖\n▸ Bot: ${config.botName}\n▸ Prefix: ${prefix}\n▸ Total Commands: ${commandHandler.commands.size}\n▸ \n▸ Categories: ${entries.length}`);
    for (const [cat, cmds] of entries) {
        const list = [...(cmds || [])].sort().map(c => `${prefix}${c}`).join('  ');
        blocks.push(`╭──「 ${cat.toUpperCase()} 」──\n${list}`);
    }
    blocks.push(footer());
    return blocks.join('\n\n');
}

export default {
    command: 'fullmenu',
    aliases: ['allmenu', 'commandslist', 'allcommands', 'fullcmds', 'fcmds', 'fm'],
    category: 'general',
    description: 'Show all commands by category (AMON-XMD style full menu)',
    usage: '.fullmenu',
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const prefix = context.prefix || config.prefixes?.[0] || '.';
        try {
            const full = buildFull(prefix);
            const chunks = [];
            let cur = '';
            for (const block of full.split('\n\n')) {
                if ((cur + '\n\n' + block).length > 3500 && cur) {
                    chunks.push(cur);
                    cur = block;
                } else {
                    cur = cur ? cur + '\n\n' + block : block;
                }
            }
            if (cur) chunks.push(cur);
            for (let i = 0; i < chunks.length; i++) {
                const img = path.join(process.cwd(), 'assets/reaper-xmd.jpg');
                if (i === 0 && fs.existsSync(img) && chunks[i].length <= 900) {
                    await sock.sendMessage(chatId, { image: { url: img }, caption: chunks[i] }, { quoted: fakeSender });
                } else {
                    await sock.sendMessage(chatId, { text: chunks[i] }, { quoted: i === 0 ? fakeSender : undefined });
                }
            }
        } catch (error) {
            await sock.sendMessage(chatId, { text: `❌ Full menu failed: ${error.message}` }, { quoted: message });
        }
    }
};
