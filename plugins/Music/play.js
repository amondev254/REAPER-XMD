import yts from 'yt-search';
import axios from 'axios';
import { fakeSender } from '../../lib/messageConfig.js';

const DL_API = 'https://api.qasimdev.dpdns.org/api/loaderto/download';
const API_KEY = 'qasim-dev';
const wait = (ms) => new Promise(r => setTimeout(r, ms));

const downloadWithRetry = async (url, retries = 3) => {
    for (let i = 0; i < retries; i++) {
        try {
            const { data } = await axios.get(DL_API, {
                params: { apiKey: API_KEY, format: 'mp3', url },
                timeout: 90000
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
    command: 'play2',
    aliases: ['plays'],
    category: 'music',
    description: 'Search and download a song as MP3 from YouTube',
    usage: '.play <song name>',
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId } = context;
        const query = args.join(' ').trim();
        
        if (!query) {
            await sock.sendMessage(chatId, { 
                text: '*Which song do you want to play?*\nUsage: .play <song name>' 
            }, { quoted: fakeSender });
            return;
        }

        try {
            // Search for the video
            const { videos } = await yts(query);
            if (!videos?.length) {
                await sock.sendMessage(chatId, { 
                    text: '❌ *No results found!*' 
                }, { quoted: fakeSender });
                return;
            }

            const video = videos[0];
            
            // Download the song
            const songData = await downloadWithRetry(video.url);

            // Get thumbnail
            let thumbnailBuffer;
            try {
                const img = await axios.get(songData.thumbnail || video.thumbnail, { 
                    responseType: 'arraybuffer', 
                    timeout: 15000 
                });
                thumbnailBuffer = Buffer.from(img.data);
            } catch {
                // No thumbnail available
            }

            // Send only the audio with context
            await sock.sendMessage(chatId, {
                audio: { url: songData.downloadUrl },
                mimetype: 'audio/mpeg',
                fileName: `${songData.title || video.title}.mp3`,
                contextInfo: {
                    externalAdReply: {
                        title: songData.title || video.title,
                        body: `${video.author?.name || 'Unknown'} • ${video.timestamp || ''}`,
                        thumbnail: thumbnailBuffer,
                        mediaType: 2,
                        sourceUrl: video.url
                    }
                }
            }, { quoted: fakeSender });

        } catch (err) {
            console.error('Play error:', err.message);
            
            const reason = err.response?.status === 408
                ? 'Download timed out. Try again in a moment.'
                : err.response?.status === 429
                    ? 'Rate limited. Wait a minute.'
                    : err.message || 'Failed to download song';
            
            await sock.sendMessage(chatId, { 
                text: `❌ *Failed:* ${reason}` 
            }, { quoted: fakeSender });
        }
    }
};