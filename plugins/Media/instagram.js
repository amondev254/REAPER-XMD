import { fakeSender } from '../../lib/messageConfig.js';
import config from '../../config.js';
import axios from 'axios';

export default {
    command: 'instagram',
    aliases: ['ig', 'igdl', 'insta'],
    category: 'media',
    description: 'Download Instagram photos, videos, reels, and carousels',
    usage: '.instagram <post url>',
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId } = context;
        const botName = config.botName || '★彡 [ ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻 ] 彡★';

        if (!args.length) {
            await sock.sendMessage(chatId, {
                text: `╭━━━ ⟮ 📸 ${botName} ⟯━━━━━━┈⊷
┃│ *INSTAGRAM DOWNLOADER*
┃│
┃│ *Usage:*
┃│ .instagram <post url>
┃│
┃│ *Examples:*
┃│ .instagram https://www.instagram.com/p/ABC123
┃│ .instagram https://www.instagram.com/reel/XYZ789
┃│ .instagram https://www.instagram.com/tv/DEF456
┃│
┃│ *Supports:*
┃│ 📷 Photos
┃│ 🎥 Videos
┃│ 🔄 Reels
┃│ 🎬 IGTV
┃│ 🖼️ Carousel posts
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`
            }, { quoted: fakeSender });
            return;
        }

        const url = args[0].trim();
        
        if (!url.includes('instagram.com') && !url.includes('instagr.am')) {
            await sock.sendMessage(chatId, {
                text: '❌ Please provide a valid Instagram URL.'
            }, { quoted: fakeSender });
            return;
        }

        try {
            // Send reaction
            await sock.sendMessage(chatId, { 
                react: { text: '📸', key: message.key } 
            }).catch(() => {});

            // Send processing message
            const processingMsg = await sock.sendMessage(chatId, {
                text: `╭━━━ ⟮ ⏳ ${botName} ⟯━━━━━━┈⊷
┃│ *DOWNLOADING...*
┃│
┃│ 📥 Fetching media from Instagram
┃│ _This may take a few seconds..._
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`
            }, { quoted: fakeSender });

            // Try multiple APIs for reliability
            const apis = [
                {
                    name: 'LolHuman',
                    url: `https://api.lolhuman.xyz/api/instagram?apikey=free&url=${encodeURIComponent(url)}`,
                    parse: (data) => {
                        if (data.status === 200 && data.result) {
                            return Array.isArray(data.result) ? data.result : [data.result];
                        }
                        return null;
                    }
                },
                {
                    name: 'Neoxr',
                    url: `https://api.neoxr.eu/api/ig?url=${encodeURIComponent(url)}&apikey=your_api_key`,
                    parse: (data) => {
                        if (data.status && data.data) {
                            return Array.isArray(data.data) ? data.data : [data.data];
                        }
                        return null;
                    }
                },
                {
                    name: 'Zain',
                    url: `https://api.zain.workers.dev/instagram?url=${encodeURIComponent(url)}`,
                    parse: (data) => {
                        if (data.success && data.media) {
                            return Array.isArray(data.media) ? data.media : [data.media];
                        }
                        return null;
                    }
                }
            ];

            let mediaUrls = null;
            let usedApi = '';

            for (const api of apis) {
                try {
                    const response = await axios.get(api.url, { 
                        timeout: 30000,
                        headers: {
                            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                        }
                    });
                    
                    const result = api.parse(response.data);
                    if (result && result.length > 0) {
                        mediaUrls = result;
                        usedApi = api.name;
                        break;
                    }
                } catch (err) {
                    console.log(`[Instagram] ${api.name} API failed:`, err.message);
                }
            }

            // Delete processing message
            try {
                await sock.sendMessage(chatId, { 
                    delete: processingMsg.key 
                });
            } catch {}

            if (!mediaUrls || mediaUrls.length === 0) {
                await sock.sendMessage(chatId, {
                    text: `❌ Failed to download from Instagram.\n\nPossible reasons:\n• The post is private\n• The URL is invalid\n• Instagram blocked the request\n• The account is banned\n\nTry using a different URL or check if the post is public.`
                }, { quoted: fakeSender });
                return;
            }

            // Send media
            let sentCount = 0;
            const maxMedia = 10;

            for (const [index, mediaUrl] of mediaUrls.entries()) {
                if (index >= maxMedia) break;
                
                try {
                    const isVideo = mediaUrl.includes('.mp4') || 
                                   mediaUrl.includes('video') || 
                                   mediaUrl.match(/\.(mp4|mov|avi|mkv)/i);

                    const caption = `📸 *Instagram Media*${mediaUrls.length > 1 ? ` (${index + 1}/${Math.min(mediaUrls.length, maxMedia)})` : ''}\n\n` +
                                   `🔗 ${url}\n` +
                                   `📡 Source: ${usedApi}\n` +
                                   `> ★彡 [ ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻 ] 彡★`;

                    if (isVideo) {
                        await sock.sendMessage(chatId, {
                            video: { url: mediaUrl },
                            caption: caption
                        }, { quoted: fakeSender });
                    } else {
                        await sock.sendMessage(chatId, {
                            image: { url: mediaUrl },
                            caption: caption
                        }, { quoted: fakeSender });
                    }
                    
                    sentCount++;
                    
                    // Small delay between sending multiple media
                    if (index < mediaUrls.length - 1) {
                        await new Promise(resolve => setTimeout(resolve, 500));
                    }
                } catch (err) {
                    console.log(`[Instagram] Failed to send media ${index + 1}:`, err.message);
                }
            }

            if (sentCount === 0) {
                await sock.sendMessage(chatId, {
                    text: '❌ Failed to send the downloaded media. Please try again.'
                }, { quoted: fakeSender });
            } else {
                // Success reaction
                await sock.sendMessage(chatId, { 
                    react: { text: '✅', key: message.key } 
                }).catch(() => {});
            }

        } catch (error) {
            console.error('[Instagram] Error:', error);
            await sock.sendMessage(chatId, {
                text: `❌ An error occurred while downloading.\n\nError: ${error.message || 'Unknown error'}`
            }, { quoted: fakeSender });
        }
    }
};