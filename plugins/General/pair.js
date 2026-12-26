import axios from 'axios';

export default {
    command: 'pair',
    aliases: ['paircode', 'session', 'getsession', 'sessionid'],
    category: 'general',
    description: 'Get session id for ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻',
    usage: '.pair 2547XXXXXXXX',
    async handler(sock, message, args, context) {
        const { chatId } = context;
        const forwardInfo = {
            forwardingScore: 1,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
                newsletterJid: '120363412640750582@newsletter',
                newsletterName: 'ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻',
                serverMessageId: -1
            }
        };

        const query = args.join('').trim();
        
        if (!query) {
            return await sock.sendMessage(chatId, {
                text: "❌ *Missing Number*\nExample: .pair 2547XXXXXXXX",
                contextInfo: forwardInfo
            }, { quoted: message });
        }

        const number = query.replace(/[^0-9]/g, '');
        
        if (number.length < 10 || number.length > 15) {
            return await sock.sendMessage(chatId, {
                text: "❌ *Invalid Format*\nPlease provide the number with country code but without + or spaces.",
                contextInfo: forwardInfo
            }, { quoted: message });
        }

        await sock.sendMessage(chatId, {
            text: "⚡ *Requesting code from server...*",
            contextInfo: forwardInfo
        }, { quoted: message });

        try {
            // Working endpoint from your HTML
            const response = await axios.get(`https://reaper-xmd-session.zone.id/code?number=${number}`, {
                timeout: 60000,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    'Accept': 'application/json'
                }
            });

            if (response.data && response.data.code) {
                const pairingCode = response.data.code;
                
                // Check for error responses
                if (pairingCode === "ERROR" || pairingCode === "SERVICE ERROR") {
                    throw new Error("Server returned an error");
                }

                const successText = `╭━━━⟮ ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻 ⟯━━━━━┈⊷\n` +
                    `┃✵╭──────────────\n` +
                    `┃✵│ ✅ *Pairing Code Generated*\n` +
                    `┃✵│ 📱 *Number:* ${number}\n` +
                    `┃✵│ 🔑 *Code:* *${pairingCode}*\n` +
                    `┃✵╰──────────────\n` +
                    `╰━━━━━━━━━━━━━━━━━━┈⊷\n\n` +
                    `*📝 How to use:*\n` +
                    `1️⃣ Open WhatsApp Settings\n` +
                    `2️⃣ Tap 'Linked Devices'\n` +
                    `3️⃣ Tap 'Link a Device'\n` +
                    `4️⃣ Select 'Link with phone number instead'\n` +
                    `5️⃣ Enter the code above\n\n` +
                    `⚠️ *Code expires in 5 minutes*`;

                await sock.sendMessage(chatId, {
                    text: successText,
                    contextInfo: forwardInfo
                }, { quoted: message });
            } else {
                throw new Error("Invalid response format");
            }
        } catch (error) {
            console.error('Pairing Plugin Error:', error.message);
            
            let errorMsg = "❌ *Pairing Failed*\n\n";
            
            if (error.code === 'ECONNABORTED') {
                errorMsg += "⏱️ *Timeout Error*\nServer took too long to respond. Please try again in 1 minute.";
            } else if (error.response?.status === 404) {
                errorMsg += "🔌 *Service Unavailable*\nThe pairing service is currently offline. Please try again later.";
            } else if (error.response?.status === 429) {
                errorMsg += "🚦 *Rate Limited*\nToo many requests. Please wait a moment and try again.";
            } else if (error.response?.status === 500) {
                errorMsg += "⚠️ *Server Error*\nThe server encountered an issue. Please try again later.";
            } else {
                errorMsg += "⚠️ *Service Error*\nThe server is currently busy. Please try again later.";
            }
            
            await sock.sendMessage(chatId, {
                text: errorMsg,
                contextInfo: forwardInfo
            }, { quoted: message });
        }
    }
};