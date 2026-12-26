import { fakeSender } from '../../lib/messageConfig.js';

export default {
    command: 'lyrics',
    aliases: ['lyric', 'songlyrics'],
    category: 'music',
    description: 'Get lyrics of a song along with artist and image',
    usage: '.lyrics <song name>',
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId } = context;
        const songTitle = args.join(' ').trim();
        
        if (!songTitle) {
            await sock.sendMessage(chatId, {
                text: '*Please enter the song name to get the lyrics!*\nUsage: `.lyrics <song name>`'
            }, { quoted: fakeSender });
            return;
        }

        try {
            const apiUrl = `https://discardapi.dpdns.org/api/music/lyrics?apikey=qasim&song=${encodeURIComponent(songTitle)}`;
            const res = await fetch(apiUrl);
            
            if (!res.ok) {
                throw new Error(`API request failed with status ${res.status}`);
            }
            
            const data = await res.json();
            const messageData = data?.result?.message;
            
            if (!messageData?.lyrics) {
                await sock.sendMessage(chatId, {
                    text: `❌ Sorry, I couldn't find any lyrics for "${songTitle}".`
                }, { quoted: fakeSender });
                return;
            }

            const { artist, lyrics, image, title, url } = messageData;
            
            // Truncate lyrics if too long
            const maxChars = 4096;
            const lyricsOutput = lyrics.length > maxChars 
                ? `${lyrics.slice(0, maxChars - 3)}...` 
                : lyrics;

            const caption = `🎵 *${title || songTitle}*
👤 *Artist:* ${artist || 'Unknown'}
🔗 *URL:* ${url || 'N/A'}

📝 *Lyrics:*
${lyricsOutput}`;

            // Send with image if available
            if (image) {
                await sock.sendMessage(chatId, {
                    image: { url: image },
                    caption: caption
                }, { quoted: fakeSender });
            } else {
                await sock.sendMessage(chatId, {
                    text: caption
                }, { quoted: fakeSender });
            }

        } catch (error) {
            console.error('Lyrics Command Error:', error);
            await sock.sendMessage(chatId, {
                text: `❌ An error occurred while fetching the lyrics for "${songTitle}".\n\nError: ${error.message || 'Unknown error'}`
            }, { quoted: fakeSender });
        }
    }
};