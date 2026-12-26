import { fakeSender } from '../../lib/messageConfig.js';

export default {
    command: 'uptime',
    aliases: ['runtime'],
    category: 'general',
    description: 'Show bot status information',
    usage: '.uptime',
    isPrefixless: true,
    handler: async (sock, message, args, context) => {
        const { chatId } = context; // Use context like the first plugin
        
        const commandHandler = (await import('../../lib/commandHandler.js')).default;
        const uptimeMs = process.uptime() * 1000;
        const formatUptime = (ms) => {
            const sec = Math.floor(ms / 1000) % 60;
            const min = Math.floor(ms / (1000 * 60)) % 60;
            const hr = Math.floor(ms / (1000 * 60 * 60)) % 24;
            const day = Math.floor(ms / (1000 * 60 * 60 * 24));
            const parts = [];
            if (day) parts.push(`${day}d`);
            if (hr) parts.push(`${hr}h`);
            if (min) parts.push(`${min}m`);
            parts.push(`${sec}s`);
            return parts.join(' ');
        };
        
        const startedAt = new Date(Date.now() - uptimeMs).toLocaleString();
        const ramMb = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
        const commandCount = commandHandler.commands.size;
        
        const text = `*ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻*\n\n` +
            `⏱ Uptime: ${formatUptime(uptimeMs)}\n`;
        
        // Also use fakeSender if needed like the first plugin
        await sock.sendMessage(chatId, { text }, { quoted: fakeSender });
    }
};