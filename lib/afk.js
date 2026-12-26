// lib/afk.js
// AFK tracker (ported from AMON-XMD, saved in data/settings.json so it survives restarts)
import { getSetting, setSetting } from './settingsStore.js';
import { cleanJid } from './isOwner.js';
import config from '../config.js';

function loadMap() {
    const raw = getSetting('afk', {});
    return raw && typeof raw === 'object' ? raw : {};
}
function saveMap(map) {
    setSetting('afk', map);
}

export function setAfk(num, reason) {
    if (!num) return;
    const map = loadMap();
    map[String(num).replace(/\D/g, '')] = { reason: reason || 'no reason given', time: Date.now() };
    saveMap(map);
}
export function removeAfk(num) {
    const map = loadMap();
    delete map[String(num).replace(/\D/g, '')];
    saveMap(map);
}
export function isAfk(num) {
    return !!loadMap()[String(num).replace(/\D/g, '')];
}

function getAllMentioned(message) {
    const all = new Set();
    const msg = message?.message || {};
    for (const val of Object.values(msg)) {
        if (!val || typeof val !== 'object') continue;
        const ctx = val.contextInfo || val.message?.contextInfo;
        if (ctx?.mentionedJid) for (const j of ctx.mentionedJid) all.add(j);
        if (ctx?.participant) all.add(ctx.participant);
        if (ctx?.quotedMessage && ctx.participant) all.add(ctx.participant);
    }
    return [...all].filter(Boolean);
}

const footer = () => `╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;

export async function handleAfk(sock, message, chatId, senderId) {
    try {
        if (!message?.message || message.key?.fromMe) return;
        if (!chatId || chatId === 'status@broadcast') return;
        const senderNum = cleanJid(senderId);
        if (!senderNum) return;

        const map = loadMap();
        if (map[senderNum]) {
            const { time } = map[senderNum];
            const mins = Math.max(0, Math.floor((Date.now() - (time || Date.now())) / 60000));
            removeAfk(senderNum);
            try {
                await sock.sendMessage(chatId, {
                    text: `╭❖✦〔 ʙᴀᴄᴋ ᴏɴʟɪɴᴇ 〕✦❖\n▸ @${senderNum} is back online.\n▸ Was AFK for ${mins} min${mins === 1 ? '' : 's'}.\n${footer()}`,
                    mentions: [senderId]
                }, { quoted: message });
            }
            catch { /* ignore */ }
            return;
        }

        const mentioned = getAllMentioned(message);
        const alerted = new Set();
        for (const jid of mentioned) {
            const num = cleanJid(jid);
            if (!num || num === senderNum || alerted.has(num)) continue;
            if (map[num]) {
                const { reason, time } = map[num];
                const mins = Math.max(0, Math.floor((Date.now() - (time || Date.now())) / 60000));
                alerted.add(num);
                try {
                    await sock.sendMessage(chatId, {
                        text: `╭❖✦〔 ᴀꜰᴋ ᴀʟᴇʀᴛ 〕✦❖\n▸ @${num} is currently AFK.\n▸ Reason: ${reason || 'none given'}\n▸ Since: ${mins} min${mins === 1 ? '' : 's'} ago\n${footer()}`,
                        mentions: [jid, senderId]
                    }, { quoted: message });
                }
                catch { /* ignore */ }
            }
        }
    }
    catch { /* ignore */ }
}

export default { setAfk, removeAfk, isAfk, handleAfk };
