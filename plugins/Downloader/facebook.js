import axios from 'axios';

export default {
    command: 'facebook',
    aliases: ['fb', 'fbdl'],
    category: 'download',
    description: 'Download Facebook videos',
    usage: '.fb <facebook video link>',
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const url = args.join(' ') ||
            message.message?.conversation ||
            message.message?.extendedTextMessage?.text;

        try {
            if (!url) {
                return await sock.sendMessage(chatId, {
                    text: '📘 *Facebook Downloader*\n\nUsage:\n.fb <facebook video link>\nExample:\n.fb https://www.facebook.com/watch?v=123456789'
                }, { quoted: message });
            }

            if (!/facebook\.com|fb\.watch/i.test(url)) {
                return await sock.sendMessage(chatId, {
                    text: '❌ Invalid Facebook link.\nPlease send a valid Facebook video URL.'
                }, { quoted: message });
            }

            await sock.sendMessage(chatId, {
                react: { text: '🔄', key: message.key }
            });

            // Try primary API first
            let videoUrl = null;
            let quality = 'Unknown';
            let title = 'Facebook Video';
            let thumbnail = null;
            let error = null;

            // API 1: ffdl2 (with quality selection)
            try {
                const apiUrl = `https://api-red-iota-56.vercel.app/downloader/ffdl2?apikey=nova_510035&url=${encodeURIComponent(url)}&quality=hd`;
                const { data } = await axios.get(apiUrl, {
                    timeout: 30000,
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                        'Accept': 'application/json'
                    }
                });

                if (data?.success && data?.video?.url) {
                    videoUrl = data.video.url;
                    quality = data.video.quality || 'HD';
                    title = data.video.title || 'Facebook Video';
                    thumbnail = data.video.thumbnail || null;
                }
            } catch (err) {
                error = err;
                console.log('ffdl2 API failed, trying fbdl...');
            }

            // API 2: fbdl (fallback)
            if (!videoUrl) {
                try {
                    const apiUrl = `https://api-red-iota-56.vercel.app/downloader/fbdl?apikey=nova_510035&url=${encodeURIComponent(url)}`;
                    const { data } = await axios.get(apiUrl, {
                        timeout: 30000,
                        headers: {
                            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                            'Accept': 'application/json'
                        }
                    });

                    if (data?.answer?.url) {
                        videoUrl = data.answer.url;
                        title = data.answer.title || 'Facebook Video';
                        thumbnail = data.answer.thumbnail || null;
                        quality = 'SD';
                    }
                } catch (err) {
                    error = err;
                    console.log('fbdl API also failed');
                }
            }

            if (!videoUrl) {
                throw new Error('No video found. The post may be private or unavailable.');
            }

            const caption = `📘 *Facebook Downloader*
━━━━━━━━━━━━━━━━━━━
🎞 *Quality:* ${quality}
📝 *Title:* ${title}

> *Downloaded by ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻 *`;

            await sock.sendMessage(chatId, {
                video: { url: videoUrl },
                mimetype: 'video/mp4',
                caption
            }, { quoted: message });

        } catch (err) {
            console.error('Facebook downloader error:', err);
            
            const errorMsg = err.code === 'ECONNABORTED'
                ? '⏱️ Request timed out. Please try again.'
                : `❌ Failed to download Facebook video.\nReason: ${err.message}`;
            
            await sock.sendMessage(chatId, {
                text: errorMsg
            }, { quoted: message });
        }
    }
};