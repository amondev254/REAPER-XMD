import axios from 'axios';
import { fakeSender } from '../../lib/messageConfig.js';

export default {
    command: 'vidsplay',
    aliases: ['vidsplaydl', 'vidsplayvideo'],
    category: 'download',
    description: 'Download video and thumbnail from Vidsplay',
    usage: '.vidsplay <Vidsplay URL>',
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId } = context;
        const url = args?.[0];
        
        if (!url) {
            await sock.sendMessage(chatId, { 
                text: '📹 *Vidsplay Downloader*\n\nPlease provide a Vidsplay URL.\nExample: .vidsplay https://www.vidsplay.com/golf-free-stock-video/' 
            }, { quoted: fakeSender });
            return;
        }

        try {
            // Send initial processing message
            await sock.sendMessage(chatId, { 
                text: '⏳ Processing your request...' 
            }, { quoted: fakeSender });

            const apiUrl = `https://discardapi.dpdns.org/api/dl/vidsplay?apikey=guru&url=${encodeURIComponent(url)}`;
            const { data } = await axios.get(apiUrl, { timeout: 30000 });

            if (!data?.status || !data.result?.length) {
                await sock.sendMessage(chatId, { 
                    text: '❌ No video found for this URL.' 
                }, { quoted: fakeSender });
                return;
            }

            const videoUrl = data.result[0].video;
            const imageUrl = data.result[0].image;

            // Send thumbnail if available
            if (imageUrl) {
                await sock.sendMessage(chatId, { 
                    image: { url: imageUrl }, 
                    caption: '🖼️ *Vidsplay Thumbnail*' 
                }, { quoted: fakeSender });
            }

            // Send video if available
            if (videoUrl) {
                // Get thumbnail for context info
                let thumbnailBuffer;
                if (imageUrl) {
                    try {
                        const img = await axios.get(imageUrl, { 
                            responseType: 'arraybuffer', 
                            timeout: 10000 
                        });
                        thumbnailBuffer = Buffer.from(img.data);
                    } catch {
                        // No thumbnail available
                    }
                }

                await sock.sendMessage(chatId, {
                    video: { url: videoUrl },
                    mimetype: 'video/mp4',
                    caption: '🎬 *Vidsplay Video*\n\n> *_Downloaded by ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻_*',
                    contextInfo: {
                        externalAdReply: {
                            title: 'Vidsplay Video',
                            body: 'Stock Video Download',
                            thumbnail: thumbnailBuffer,
                            mediaType: 1,
                            sourceUrl: url
                        }
                    }
                }, { quoted: fakeSender });
            } else {
                await sock.sendMessage(chatId, { 
                    text: '❌ No video URL found in the response.' 
                }, { quoted: fakeSender });
            }

        } catch (error) {
            console.error('Vidsplay plugin error:', error);
            
            let errorMessage = '❌ Failed to fetch Vidsplay video.';
            
            if (error.code === 'ECONNABORTED') {
                errorMessage = '❌ Request timed out. The API may be slow or unreachable.';
            } else if (error.response) {
                errorMessage = `❌ API Error: ${error.response.status} - ${error.response.statusText}`;
            } else if (error.message) {
                errorMessage = `❌ Error: ${error.message}`;
            }
            
            await sock.sendMessage(chatId, { 
                text: errorMessage 
            }, { quoted: fakeSender });
        }
    }
};