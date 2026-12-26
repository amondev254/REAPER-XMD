import config from '../../config.js';

export default {
    command: 'deploy',
    aliases: ['deployment', 'howtodeploy', 'pairing', 'howtopair'],
    category: 'general',
    description: 'Show how to deploy REAPER-XMD and pair your number from the terminal',
    usage: '.deploy',
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const p = config.prefix || config.prefixes?.[0] || '.';
        const text =
`╭━━━ ⟮ ⚡ ${config.botName} ⟯━━━━━━┈⊷
┃ 🚀 *HOW TO DEPLOY & PAIR*
┃
┃ *Terminal pairing (best way):*
┃ 1. Fork or clone:
┃    github.com/amondev254/REAPER-XMD
┃ 2. Put the files on your host:
┃    panel, Render, Railway, Koyeb, or VPS.
┃ 3. Open the host terminal or SSH in.
┃ 4. Run: npm install
┃ 5. Run: npm start
┃ 6. Wait for: "Your number:"
┃ 7. Type your full number with country code.
┃    Example: 254712345678
┃ 8. Copy the pairing code on the screen.
┃ 9. On your phone open WhatsApp:
┃    Linked devices -> Link a device
┃    -> Link with phone number instead
┃ 10. Type the code. The bot connects.
┃
┃ *No terminal? (Render logs, panel):*
┃ Set env PAIRING_NUMBER to your number,
┃ start the bot, and read the code in the logs.
┃
┃ *Session ID websites keep crashing.*
┃ Use terminal pairing instead. You can still
┃ set env SESSION or SESSION_ID if you have one.
┃
┃ Keep the session folder safe. It keeps the
┃ bot logged in after restarts.
┃
┃ *Saved settings:*
┃ Settings you change with commands stay after
┃ a restart (data/settings.json).
┃
┃ *Other commands:*
┃ ${p}changelog — see all updates
┃ ${p}update — update the bot
┃ ${p}settings — see your settings
╰━━━━━━━━━━━━━━━━━━┈⊷`;
        await sock.sendMessage(chatId, { text }, { quoted: message });
    }
};
