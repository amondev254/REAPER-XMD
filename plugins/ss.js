import axios from 'axios';

const AXIOS_DEFAULTS = {
    timeout: 15000,
    headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json, text/plain, */*'
    }
};

export default {
    command: 'screenshot',
    aliases: ['ss', 'ssweb'],
    category: 'tools',
    description: 'Get a screenshot of a website',
    usage: '.screenshot <url>',
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        let url = args?.[0]?.trim();

        if (!url) {
            return await sock.sendMessage(chatId, { 
                text: '🌐 *Website Screenshot*\n\nUsage:\n.screenshot <url>\nExample:\n.screenshot https://github.com' 
            }, { quoted: message });
        }

        if (!/^https?:\/\//i.test(url)) {
            url = `https://${url}`;
        }

        try {
            new URL(url);
        } catch {
            return await sock.sendMessage(chatId, { 
                text: '❌ Invalid URL provided.' 
            }, { quoted: message });
        }

        try {
            // Send initial reaction
            await sock.sendMessage(chatId, {
                react: { text: '🔄', key: message.key }
            });

            // Try three different endpoints
            const endpoints = [
                { 
                    url: `https://veron-apis.zone.id/tools/screenshot?url=${encodeURIComponent(url)}&type=image`,
                    type: 'image',
                    handler: async (response) => {
                        return { buffer: response.data, type: 'image' };
                    }
                },
                { 
                    url: `https://veron-apis.zone.id/tools/screenshot?url=${encodeURIComponent(url)}&type=json`,
                    type: 'json',
                    handler: async (response) => {
                        const data = response.data;
                        if (data?.url) {
                            // Fetch the image from the URL
                            const imageResponse = await axios.get(data.url, {
                                ...AXIOS_DEFAULTS,
                                responseType: 'arraybuffer'
                            });
                            return { buffer: imageResponse.data, type: 'image' };
                        }
                        throw new Error('No image URL in JSON response');
                    }
                },
                { 
                    url: `https://veron-apis.zone.id/tools/screenshot?url=${encodeURIComponent(url)}&type=base64`,
                    type: 'base64',
                    handler: async (response) => {
                        const data = response.data;
                        if (data?.base64) {
                            // Convert base64 to buffer
                            const base64Data = data.base64.replace(/^data:image\/\w+;base64,/, '');
                            const buffer = Buffer.from(base64Data, 'base64');
                            return { buffer, type: 'image' };
                        }
                        throw new Error('No base64 data in response');
                    }
                }
            ];

            let result = null;
            let lastError = null;

            // Try each endpoint until one works
            for (const endpoint of endpoints) {
                try {
                    console.log(`Trying screenshot endpoint: ${endpoint.type}`);
                    
                    const response = await axios.get(endpoint.url, {
                        ...AXIOS_DEFAULTS,
                        responseType: endpoint.type === 'image' ? 'arraybuffer' : 'json'
                    });

                    result = await endpoint.handler(response);
                    console.log(`Success with endpoint: ${endpoint.type}`);
                    break;
                } catch (error) {
                    console.error(`Endpoint ${endpoint.type} failed:`, error.message);
                    lastError = error;
                    continue;
                }
            }

            if (!result) {
                throw new Error(`All endpoints failed: ${lastError?.message || 'Unknown error'}`);
            }

            const caption = `🌐 *Website Screenshot*
━━━━━━━━━━━━━━━━━━━
🔗 *URL:* ${url}
📸 *Type:* Web Capture

> *Downloaded by ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻 *`;

            await sock.sendMessage(chatId, { 
                image: { buffer: result.buffer }, 
                caption 
            }, { quoted: message });

        } catch (error) {
            console.error('Screenshot plugin error:', error);
            
            if (error.code === 'ECONNABORTED') {
                await sock.sendMessage(chatId, { 
                    text: '⏱️ Request timed out. The site may be slow or unreachable.' 
                }, { quoted: message });
            } else {
                await sock.sendMessage(chatId, { 
                    text: `❌ Failed to fetch screenshot.\nReason: ${error.message}\n\nMake sure the URL is correct and accessible.` 
                }, { quoted: message });
            }
        }
    }
};