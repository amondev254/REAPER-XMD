import fs from 'fs';
import path from 'path';
import config from '../../config.js';
const warningsPath = path.join(process.cwd(), 'data', 'warnings.json');
function readWarnings() { try { return JSON.parse(fs.readFileSync(warningsPath, 'utf8')); } catch { return {}; } }
function saveWarnings(w) { try { fs.mkdirSync(path.dirname(warningsPath), { recursive: true }); fs.writeFileSync(warningsPath, JSON.stringify(w, null, 2)); } catch { /* ignore */ } }
export default {
    command: 'resetwarn', aliases: ['delwarn', 'clearwarn'], category: 'admin',
    description: 'Reset warnings for a user', usage: '.resetwarn @user / reply', groupOnly: true, adminOnly: true,
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        try {
            const ci = message.message?.extendedTextMessage?.contextInfo || {};
            let target = ci.mentionedJid?.[0] || ci.participant || null;
            if (!target) {
                const num = args.join(' ').replace(/\D/g, '');
                if (num.length >= 7) target = `${num}@s.whatsapp.net`;
            }
            if (!target) return await sock.sendMessage(chatId, { text: `╭❖✦〔 ʀᴇꜱᴇᴛᴡᴀʀɴ 〕✦❖\n▸ Mention or reply to the user.\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS` }, { quoted: message });
            const w = readWarnings();
            if (w[chatId]) { delete w[chatId][target]; saveWarnings(w); }
            await sock.sendMessage(chatId, { text: `✅ Warns cleared for @${target.split('@')[0]}.`, mentions: [target] }, { quoted: message });
        } catch (e) {
            await sock.sendMessage(chatId, { text: `❌ Failed: ${String(e.message || e).slice(0, 80)}` }, { quoted: message });
        }
    }
};
