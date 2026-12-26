import fs from 'fs';
import path from 'path';
import config from '../../config.js';

function readChangelog() {
    const local = path.join(process.cwd(), 'CHANGELOG.md');
    try {
        return fs.readFileSync(local, 'utf8');
    }
    catch {
        return '';
    }
}

function parseChangelog(text, max = 6) {
    const sections = [];
    let cur = null;
    for (const line of String(text || '').split(/\r?\n/)) {
        const m = line.match(/^##\s+v?([0-9][^\s]*)/);
        if (m) {
            cur = { version: m[1], items: [] };
            sections.push(cur);
            continue;
        }
        if (cur) {
            const b = line.match(/^\s*[-*]\s+(.+)/);
            if (b) cur.items.push(b[1].trim());
        }
    }
    return sections.filter(s => s.items.length).slice(0, max);
}

export default {
    command: 'updatelist',
    aliases: ['changelog', 'updates', 'whatsnew', 'version', 'releasehistory'],
    category: 'general',
    description: 'Show the REAPER-XMD update list and what changed in each version',
    usage: '.changelog',
    isPrefixless: false,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const p = config.prefix || config.prefixes?.[0] || '.';
        const header = `╭━━━ ⟮ ⚡ ${config.botName} ⟯━━━━━━┈⊷`;
        const footer = `╰━━━━━━━━━━━━━━━━━━┈⊷`;
        try {
            const text = readChangelog();
            const versions = parseChangelog(text, 6);
            if (!versions.length) {
                return await sock.sendMessage(chatId, {
                    text: `${header}\n┃ 📋 Could not load the update list right now.\n${footer}`
                }, { quoted: message });
            }
            const installed = String(config.version || '').trim();
            const body = versions.map((v, i) => {
                const tag = v.version === installed ? ' (installed)' : (i === 0 ? ' (latest)' : '');
                const items = v.items.slice(0, 8).map(it => `┃ ▸ ${it}`).join('\n');
                return `┃\n┃ *v${v.version}*${tag}\n${items}`;
            }).join('\n');
            let out = `${header}\n┃ 🔖 Current version: *${installed || 'unknown'}*\n┃ 📚 Library: ${config.library || 'Baileys'}${body}\n${footer}\n\n▸ Use ${p}deploy to see how to pair from the terminal.`;
            if (out.length > 3900) out = out.slice(0, 3850) + `\n${footer}`;
            await sock.sendMessage(chatId, { text: out }, { quoted: message });
        }
        catch (error) {
            await sock.sendMessage(chatId, {
                text: `${header}\n┃ ❌ Could not load the update list.\n┃ ${String(error.message || error).slice(0, 80)}\n${footer}`
            }, { quoted: message });
        }
    }
};
