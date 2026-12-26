import config from '../../config.js';
const box = (title, body) => `╭❖✦〔 ${title} 〕✦❖\n▸ ${body}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
const timers = (globalThis.__reaperGroupTimers ||= new Map());
function parseDelay(text) {
    if (!text) return null;
    const m = String(text).trim().match(/^(\d+)\s*(s|sec|secs|m|min|mins|h|hr|hrs)$/i);
    if (!m) return null;
    const n = Number(m[1]);
    const unit = m[2].toLowerCase();
    if (unit.startsWith('s')) return n * 1000;
    if (unit.startsWith('h')) return n * 3600 * 1000;
    return n * 60 * 1000;
}
export default {
    command: 'close', aliases: ['closegc'], category: 'admin',
    description: 'Close the group so only admins can talk. Add a delay like 10m.', usage: '.close [10m]', groupOnly: true, adminOnly: true,
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        const key = `${chatId}:close`;
        const delay = parseDelay(args?.[0]);
        const run = async () => {
            try {
                await sock.groupSettingUpdate(chatId, 'announcement');
                await sock.sendMessage(chatId, { text: box('CLOSE', 'Group closed. Only admins can send messages now.') });
            } catch (e) {
                await sock.sendMessage(chatId, { text: box('ERROR', `Failed: ${String(e.message || e).slice(0, 80)}`) });
            }
        };
        if (timers.get(key)) { clearTimeout(timers.get(key)); timers.delete(key); }
        if (delay !== null) {
            const t = setTimeout(run, delay);
            timers.set(key, t);
            return await sock.sendMessage(chatId, { text: box('TIMER SET', `Group will close in ${args[0]}.`) }, { quoted: message });
        }
        await run();
    }
};
