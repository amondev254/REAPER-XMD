import axios from 'axios';
import yts from 'yt-search';
import { fakeSender } from '../../lib/messageConfig.js';

const DL_API = 'https://api.qasimdev.dpdns.org/api/loaderto/download';
const API_KEY = 'xbps-install-Syu';
const wait = (ms) => new Promise(r => setTimeout(r, ms));

const downloadWithRetry = async (url, retries = 3) => {
    for (let i = 0; i < retries; i++) {
        try {
            const { data } = await axios.get(DL_API, {
                params: { apiKey: API_KEY, format: 'mp3', url },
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
    command: 'song2',
    aliases: ['music2'],
    category: 'music',
    description: 'Download song from YouTube (MP3)',
    usage: '.song <song name | youtube link>',
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId } = context;
        const query = args.join(' ').trim();
        
        if (!query) {
            await sock.sendMessage(chatId, { 
                text: '🎵 *Song Downloader*\n\nUsage:\n.song <song name | YouTube link>' 
            }, { quoted: fakeSender });
            return;
        }

        try {
            let video;
            
            // Check if it's a YouTube link
            if (query.includes('youtube.com') || query.includes('youtu.be')) {
                // For direct links, we need to get video info
                const { videos } = await yts(query);
                if (!videos?.length) {
                    await sock.sendMessage(chatId, { 
                        text: '❌ No results found.' 
                    }, { quoted: fakeSender });
                    return;
                }
                video = videos[0];
            } else {
                // Search for the song
                const { videos } = await yts(query);
                if (!videos?.length) {
                    await sock.sendMessage(chatId, { 
                        text: '❌ No results found.' 
                    }, { quoted: fakeSender });
                    return;
                }
                video = videos[0];
            }

            // Download the song
            const audio = await downloadWithRetry(video.url);

            // Get thumbnail for context info
            let thumbnailBuffer;
            try {
                const img = await axios.get(video.thumbnail, { 
                    responseType: 'arraybuffer', 
                    timeout: 15000 
                });
                thumbnailBuffer = Buffer.from(img.data);
            } catch {
                // No thumbnail available
            }

            // Send only the audio with context info
            await sock.sendMessage(chatId, {
                audio: { url: audio.downloadUrl },
                mimetype: 'audio/mpeg',
                fileName: `${audio.title || video.title || 'song'}.mp3`,
                ptt: false,
                contextInfo: {
                    externalAdReply: {
                        title: audio.title || video.title || 'Song',
                        body: `${video.author?.name || 'Unknown'} • ${video.timestamp || ''}`,
                        thumbnail: thumbnailBuffer,
                        mediaType: 2,
                        sourceUrl: video.url
                    }
                }
            }, { quoted: fakeSender });

        } catch (err) {
            console.error('Song plugin error:', err.message);
            
            const reason = err.response?.status === 408
                ? 'Download timed out. Try again.'
                : err.message || 'Failed to download song';
            
            await sock.sendMessage(chatId, { 
                text: `❌ Failed: ${reason}` 
            }, { quoted: fakeSender });
        }
    }
};