import { join, relative } from 'path';
import fs from 'fs';

function listPluginFiles(dir) {
    const out = [];
    if (!fs.existsSync(dir)) return out;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) out.push(...listPluginFiles(full));
        else if (entry.name.endsWith('.js')) out.push(full);
    }
    return out;
}

export default {
    command: 'delplugin',
    aliases: ['deleteplugin', 'rmplugin'],
    category: 'owner',
    description: 'Delete a plugin by name (owner only)',
    usage: '.delplugin <plugin_name>',
    ownerOnly: true,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        try {
            if (!args || !args[0]) {
                return await sock.sendMessage(chatId, {
                    text: `*🌟Example usage:*\n.delplugin viewonce`
                }, { quoted: message });
            }
            const pluginsDir = join(process.cwd(), 'plugins');
            const wanted = String(args[0]).replace(/\.js$/i, '');
            const files = listPluginFiles(pluginsDir);
            const match = files.find(f => f.endsWith(`${wanted}.js`) && f.split('/').pop() === `${wanted}.js`);
            if (!match) {
                return await sock.sendMessage(chatId, {
                    text: `🗃️ Plugin \`${wanted}\` does not exist.`
                }, { quoted: message });
            }
            fs.unlinkSync(match);
            await sock.sendMessage(chatId, {
                text: `⚠️ Plugin "${wanted}.js" has been deleted.\nFolder: ${relative(pluginsDir, match)}`
            }, { quoted: message });
        }
        catch (err) {
            console.error('rmplugin error:', err);
            await sock.sendMessage(chatId, { text: `❌ Failed to delete plugin: ${err.message}` }, { quoted: message });
        }
    }
};
