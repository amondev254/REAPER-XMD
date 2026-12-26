import config from '../../config.js';
import commandHandler from '../../lib/commandHandler.js';
import { fakeSender } from '../../lib/messageConfig.js';
import path from 'path';
import fs from 'fs';

function getGreeting() {
    const now = new Date();
    const nairobiTime = new Date(now.toLocaleString('en-US', { timeZone: 'Africa/Nairobi' }));
    const currentHour = nairobiTime.getHours();
    if (currentHour >= 5 && currentHour < 12) return '🌅 Good morning';
    if (currentHour >= 12 && currentHour < 17) return '☀️ Good afternoon';
    if (currentHour >= 17 && currentHour < 20) return '🌆 Good evening';
    return '🌙 Good night';
}

function getCurrentTime() {
    const now = new Date();
    return now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        timeZone: 'Africa/Nairobi'
    });
}

function getCurrentDate() {
    const now = new Date();
    return now.toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'Africa/Nairobi'
    });
}

function getRandomQuote() {
    const quotes = [
        "Dream big, work hard.",
        "Stay humble, hustle hard.",
        "Believe in yourself.",
        "Success is earned, not given.",
        "Actions speak louder than words.",
        "The best is yet to come."
    ];
    return quotes[Math.floor(Math.random() * quotes.length)];
}

export default {
    command: 'menu',
    aliases: ['help', 'commands'],
    category: 'general',
    description: 'Show all commands',
    usage: '.menu [command]',
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId, prefix: contextPrefix } = context;
        const prefix = contextPrefix || config.prefixes[0];
        const imagePath = path.join(process.cwd(), 'assets/thumb.png');
        
        // If a command name is provided, show detailed info
        if (args.length) {
            const searchTerm = args[0].toLowerCase();
            let cmd = commandHandler.commands.get(searchTerm);
            if (!cmd && commandHandler.aliases.has(searchTerm)) {
                const mainCommand = commandHandler.aliases.get(searchTerm);
                cmd = commandHandler.commands.get(mainCommand);
            }
            
            if (!cmd) {
                await sock.sendMessage(chatId, {
                    text: `❌ Command "${args[0]}" not found.\n\nUse ${prefix}menu to see all commands.`
                }, { quoted: fakeSender });
                return;
            }
            
            const text = `╭━━━━━━━━━━━━━━⬣\n` +
                        `┃ 📌 ${cmd.command.toUpperCase()}\n` +
                        `┃\n` +
                        `┃ ${cmd.description || 'No description'}\n` +
                        `┃\n` +
                        `┃ Usage: ${cmd.usage || prefix + cmd.command}\n` +
                        `┃\n` +
                        `┃ Aliases: ${cmd.aliases ? cmd.aliases.join(', ') : 'None'}\n` +
                        `┃ Category: ${cmd.category || 'General'}\n` +
                        `╰━━━━━━━━━━━━━━⬣`;
            
            if (fs.existsSync(imagePath)) {
                await sock.sendMessage(chatId, {
                    image: { url: imagePath },
                    caption: text
                }, { quoted: fakeSender });
            } else {
                await sock.sendMessage(chatId, { text }, { quoted: fakeSender });
            }
            return;
        }
        
        // Main menu
        const greeting = getGreeting();
        const currentTime = getCurrentTime();
        const currentDate = getCurrentDate();
        const randomQuote = getRandomQuote();
        const pushName = message?.pushName || 'User';
        
        let menuText = `${greeting}, ${pushName}!\n\n`;
        menuText += `✨ "${randomQuote}" ✨\n\n`;
        
        menuText += `╭━━━ ⟮ ${config.botName} ⟯━━━━━━┈⊷\n`;
        menuText += `┃╭──────────────\n`;
        menuText += `┃│ Commander: ${pushName}\n`;
        menuText += `┃│ Plugins: ${commandHandler.commands.size}\n`;
        menuText += `┃│ Time: ${currentTime}\n`;
        menuText += `┃│ Date: ${currentDate}\n`;
        menuText += `┃│ Prefix: ${prefix}\n`;
        menuText += `┃│ Library: ${config.library || 'AMON-BAILEYS'}\n`;
        menuText += `┃│ Version: ${config.version || '3.0.0'}\n`;
        menuText += `┃╰──────────────\n`;
        menuText += `╰━━━━━━━━━━━━━━━━━━┈⊷\n\n`;
        menuText += `━━━━━━━━━━━━━━━━━━━━\n`;
        
        // Commands by category
        const categories = commandHandler.categories;
        const categoryEntries = categories instanceof Map ? [...categories.entries()] : Object.entries(categories);
        
        for (const [cat, cmds] of categoryEntries) {
            menuText += ` ╭─────「 ${cat.toUpperCase()} 」───┈⊷ \n`;
            const sortedCmds = Array.isArray(cmds) ? cmds.sort() : cmds;
            for (const cmd of sortedCmds) {
                menuText += ` ││◦➛  ${cmd}\n`;
            }
            menuText += ` ╰──────────────┈⊷ \n`;
        }
        
        menuText += `\n━━━━━━━━━━━━━━━━━━━━\n`;
        menuText += `💡 Tip: Use ${prefix}help <command> for details.`;
        
        if (fs.existsSync(imagePath)) {
            await sock.sendMessage(chatId, {
                image: { url: imagePath },
                caption: menuText
            }, { quoted: fakeSender });
        } else {
            await sock.sendMessage(chatId, { text: menuText }, { quoted: fakeSender });
        }
    }
};