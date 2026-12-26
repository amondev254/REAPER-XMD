export default {
    command: 'ping',
    aliases: ['p', 'pong'],
    category: 'general',
    description: 'Check bot response time',
    usage: '.ping',
    isPrefixless: true,
    async handler(sock, message, _args) {
        const start = Date.now();
        const chatId = message.key.remoteJid;
        
        // Send initial message
        const sent = await sock.sendMessage(chatId, {
            text: '⏳ Pinging...'
        });
        
        const end = Date.now();
        const latency = end - start;
        
        // Edit the same message with the result
        await sock.sendMessage(chatId, {
            text: `🏓 *Pong!*\n_⏱️ ${latency}ms_`,
            edit: sent.key
        });
    }
};