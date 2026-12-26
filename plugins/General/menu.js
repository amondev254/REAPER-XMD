import config from '../../config.js';
import commandHandler from '../../lib/commandHandler.js';
import store from '../../lib/lightweight_store.js';
import { fakeSender } from '../../lib/messageConfig.js';
import { cleanJid } from '../../lib/isOwner.js';
import path from 'path';
import fs from 'fs';

const activeMenus = new Map();
let listenerAttached = false;

function getGreeting() {
    const now = new Date();
    const nairobiTime = new Date(now.toLocaleString('en-US', { timeZone: 'Africa/Nairobi' }));
    const h = nairobiTime.getHours();
    if (h >= 5 && h < 12) return '🌅 Good morning';
    if (h >= 12 && h < 17) return '☀️ Good afternoon';
    if (h >= 17 && h < 20) return '🌆 Good evening';
    return '🌙 Good night';
}

function footer() {
    return `╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
}

function categoryList() {
    const cats = [...commandHandler.categories.keys()].sort();
    return cats.map((cat, i) => ({ n: i + 1, cat, cmds: [...(commandHandler.categories.get(cat) || [])].sort() }));
}

function categoryText(entry, prefix) {
    return `╭❖✦〔 ${entry.cat.toUpperCase()} ᴍᴇɴᴜ 〕✦❖\n` +
        entry.cmds.map(c => `▸ ${prefix}${c}`).join('\n') +
        `\n${footer()}`;
}

async function mainMenuText(sock, message, context) {
    const prefix = context.prefix || config.prefixes?.[0] || '.';
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const senderNum = cleanJid(senderId) || 'user';
    let mode = 'public';
    try { mode = await store.getBotMode(); } catch { /* ignore */ }
    const cats = categoryList();
    return `╭❖✦〔 ᴍᴇɴᴜ 〕✦❖\n` +
        `▸ \n` +
        `▸ ${getGreeting()}, @${senderNum}\n` +
        `▸ \n` +
        `▸ Bot: ${config.botName}\n` +
        `▸ Prefix: ${prefix}\n` +
        `▸ Mode: ${mode}\n` +
        `▸ Library: ${config.library || 'AMON-BAILEYS'}\n` +
        `▸ Version: ${config.version}\n` +
        `▸ Total Commands: ${commandHandler.commands.size}\n` +
        `▸ \n` +
        `▸ Reply with a number:\n` +
        cats.map(c => `▸ ${c.n}. ${c.cat.toUpperCase()}`).join('\n') + '\n' +
        footer();
}

function attachMenuListener(sock) {
    if (listenerAttached || !sock?.ev?.on) return;
    listenerAttached = true;
    sock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;
        for (const m of messages || []) {
            try {
                if (!m?.message || m.key?.fromMe) continue;
                const chatId = m.key.remoteJid;
                const senderId = m.key.participant || m.key.remoteJid;
                const key = `${chatId}:${cleanJid(senderId)}`;
                const session = activeMenus.get(key);
                if (!session || Date.now() > session.expires) continue;
                const text = (m.message.conversation || m.message.extendedTextMessage?.text || '').trim();
                if (!/^\d{1,2}$/.test(text)) continue;
                const n = Number(text);
                const prefix = session.prefix || config.prefixes?.[0] || '.';
                if (n === 0) {
                    const menuText = await mainMenuText(sock, m, { senderId, prefix });
                    session.expires = Date.now() + 3 * 60 * 1000;
                    const img = path.join(process.cwd(), 'assets/reaper-xmd.jpg');
                    if (fs.existsSync(img)) {
                        await sock.sendMessage(chatId, { image: { url: img }, caption: menuText, mentions: [senderId] }, { quoted: m });
                    } else {
                        await sock.sendMessage(chatId, { text: menuText, mentions: [senderId] }, { quoted: m });
                    }
                    continue;
                }
                const cats = categoryList();
                const entry = cats.find(c => c.n === n);
                if (!entry) continue;
                activeMenus.delete(key);
                await sock.sendMessage(chatId, { text: categoryText(entry, prefix), mentions: [senderId] }, { quoted: m });
            }
            catch { /* ignore */ }
        }
    });
}

export default {
    command: 'menu',
    aliases: ['help', 'commands'],
    category: 'general',
    description: 'Interactive menu by category. Reply with a number to open a category.',
    usage: '.menu [category|command]',
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const chatId = context.chatId || message.key.remoteJid;
        const senderId = context.senderId || message.key.participant || chatId;
        const prefix = context.prefix || config.prefixes?.[0] || '.';
        const imagePath = path.join(process.cwd(), 'assets/reaper-xmd.jpg');

        try {
            if (args.length) {
                const term = args.join(' ').toLowerCase().trim();
                const cats = categoryList();
                const catEntry = cats.find(c => c.cat === term || c.cat.toLowerCase() === term);
                if (catEntry) {
                    return await sock.sendMessage(chatId, { text: categoryText(catEntry, prefix), mentions: [senderId] }, { quoted: fakeSender });
                }
                let cmd = commandHandler.commands.get(term);
                if (!cmd && commandHandler.aliases.has(term)) {
                    cmd = commandHandler.commands.get(commandHandler.aliases.get(term));
                }
                if (!cmd) {
                    await sock.sendMessage(chatId, { text: `❌ Command or category "${args[0]}" not found.\nUse ${prefix}menu to see all.` }, { quoted: fakeSender });
                    return;
                }
                const text = `╭❖✦〔 ${cmd.command.toUpperCase()} 〕✦❖\n` +
                    `▸ ${cmd.description || 'No description'}\n` +
                    `▸ Usage: ${cmd.usage || prefix + cmd.command}\n` +
                    `▸ Aliases: ${cmd.aliases?.length ? cmd.aliases.join(', ') : 'None'}\n` +
                    `▸ Category: ${cmd.category || 'general'}\n` +
                    footer();
                return await sock.sendMessage(chatId, { text }, { quoted: fakeSender });
            }

            attachMenuListener(sock);
            activeMenus.set(`${chatId}:${cleanJid(senderId)}`, { expires: Date.now() + 3 * 60 * 1000, prefix });
            const menuText = await mainMenuText(sock, message, { ...context, senderId, prefix });
            if (fs.existsSync(imagePath)) {
                await sock.sendMessage(chatId, { image: { url: imagePath }, caption: menuText, mentions: [senderId] }, { quoted: fakeSender });
            } else {
                await sock.sendMessage(chatId, { text: menuText, mentions: [senderId] }, { quoted: fakeSender });
            }
        } catch (error) {
            console.error('Menu error:', error);
            await sock.sendMessage(chatId, { text: `❌ Menu failed: ${error.message}` }, { quoted: message });
        }
    }
};
