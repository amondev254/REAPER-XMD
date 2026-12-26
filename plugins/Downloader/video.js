import axios from 'axios';
import yts from 'yt-search';
import { fakeSender } from '../../lib/messageConfig.js';

const DL_API = 'https://api.qasimdev.dpdns.org/api/loaderto/download';
const API_KEY = 'qasim-dev';
const wait = (ms) => new Promise(r => setTimeout(r, ms));

const downloadWithRetry = async (url, retries = 3) => {
    for (let i = 0; i < retries; i++) {
        try {
            const { data } = await axios.get(DL_API, {
                params: { apiKey: API_KEY, format: '360', url },
                timeout: 120000
            });
            if (data?.data?.downloadUrl)
                return data.data;
            throw new Error('No download URL');
        }
        catch (err) {
            if (i === retries - 1)
                throw err;
            console.log(`Download attempt ${i + 1} failed, retrying in 5s...`);
            await wait(5000);
        }
    }
    throw new Error('All download attempts failed');
};

export default {
    command: 'video',
    aliases: ['ytmp4', 'ytvideo', 'ytdl'],
    category: 'download',
    description: 'Download YouTube videos by link or search',
    usage: '.video <youtube link | search query>',
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId } = context;
        const query = args.join(' ').trim();
        
        if (!query) {
            await sock.sendMessage(chatId, { 
                text: '🎥 *What video do you want to download?*\nExample:\n.video Alan Walker Faded' 
            }, { quoted: fakeSender });
            return;
        }

        try {
            let videoUrl;
            let videoTitle;
            let videoThumbnail;
            
            // Check if it's a URL or search query
            if (query.startsWith('http://') || query.startsWith('https://')) {
                videoUrl = query;
            } else {
                const { videos } = await yts(query);
                if (!videos?.length) {
                    await sock.sendMessage(chatId, { 
                        text: '❌ No videos found!' 
                    }, { quoted: fakeSender });
                    return;
                }
                videoUrl = videos[0].url;
                videoTitle = videos[0].title;
                videoThumbnail = videos[0].thumbnail;
            }

            // Validate YouTube URL
            const validYT = videoUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([a-zA-Z0-9_-]{11})/);
            if (!validYT) {
                await sock.sendMessage(chatId, { 
                    text: '❌ Not a valid YouTube link!' 
                }, { quoted: fakeSender });
                return;
            }

            const ytId = validYT[1];
            const thumb = videoThumbnail || `https://i.ytimg.com/vi/${ytId}/sddefault.jpg`;

            // Download the video
            const videoData = await downloadWithRetry(videoUrl);

            // Get thumbnail for context info
            let thumbnailBuffer;
            try {
                const img = await axios.get(thumb, { 
                    responseType: 'arraybuffer', 
                    timeout: 15000 
                });
                thumbnailBuffer = Buffer.from(img.data);
            } catch {
                // No thumbnail available
            }

            // Send only the video with context info
            await sock.sendMessage(chatId, {
                video: { url: videoData.downloadUrl },
                mimetype: 'video/mp4',
                fileName: `${videoData.title || videoTitle || 'video'}.mp4`,
                caption: `🎬 *${videoData.title || videoTitle || 'Video'}*\n\n> *_Downloaded by ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻_*`,
                contextInfo: {
                    externalAdReply: {
                        title: videoData.title || videoTitle || 'Video',
                        body: 'YouTube Video',
                        thumbnail: thumbnailBuffer,
                        mediaType: 1,
                        sourceUrl: videoUrl
                    }
                }
            }, { quoted: fakeSender });

        } catch (err) {
            console.error('[VIDEO] Error:', err.message);
            
            const reason = err.response?.status === 408
                ? 'Download timed out. Try again.'
                : err.message || 'Failed to download video';
            
            await sock.sendMessage(chatId, { 
                text: `❌ Download failed!\nReason: ${reason}` 
            }, { quoted: fakeSender });
        }
    }
};