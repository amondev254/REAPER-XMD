import axios from 'axios';

export default {
    command: 'tiktok',
    aliases: ['tt', 'ttdl', 'tiktokdl'],
    category: 'download',
    description: 'Download TikTok video without watermark',
    usage: '.tiktok <TikTok URL>',
    async handler(sock, message, args, context) {
        const { chatId, rawText } = context;
        const prefix = rawText.match(/^[.!#]/)?.[0] || '.';
        const commandPart = rawText.slice(prefix.length).trim();
        const parts = commandPart.split(/\s+/);
        const url = parts.slice(1).join(' ').trim();

        if (!url) {
            return await sock.sendMessage(chatId, {
                text: '🎵 *TikTok Downloader*\n\nPlease provide a TikTok URL.\nExample:\n.tiktok https://vm.tiktok.com/XXXX'
            }, { quoted: message });
        }

        try {
            await sock.sendMessage(chatId, {
                text: '⏳ Downloading TikTok video...'
            }, { quoted: message });

            // New API endpoint
            const apiUrl = `https://api-red-iota-56.vercel.app/downloader/tikdl?apikey=nova_510035&url=${encodeURIComponent(url)}`;
            
            const { data } = await axios.get(apiUrl, {
                timeout: 30000,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    'Accept': 'application/json'
                }
            });

            if (!data?.answer?.downloadLink) {
                throw new Error('No video found');
            }

            const res = data.answer;
            const videoUrl = res.downloadLink;
            const musicUrl = res.mp3DownloadLink;

            const caption = `🎵 *TikTok Downloader*
━━━━━━━━━━━━━━━━━━━
👤 *Author:* ${res.author || 'Unknown'}
❤️ *Likes:* ${res.likes || 0}
💬 *Comments:* ${res.comments || 0}

📝 *Caption:*
${res.description || 'No caption'}

🎵 *Audio available:* ${musicUrl ? '✅' : '❌'}
━━━━━━━━━━━━━━━━━━━
> *Downloaded by ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻*`;

            await sock.sendMessage(chatId, {
                video: { url: videoUrl },
                mimetype: 'video/mp4',
                caption
            }, { quoted: message });

        } catch (error) {
            console.error('TikTok plugin error:', error);
            
            const errorMsg = error.code === 'ECONNABORTED' 
                ? '⏱️ Request timed out. Please try again.'
                : `❌ Failed to download TikTok video.\nReason: ${error.message}`;
            
            await sock.sendMessage(chatId, {
                text: errorMsg
            }, { quoted: message });
        }
    }
};