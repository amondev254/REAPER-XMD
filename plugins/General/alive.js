import config from '../../config.js';
import { fakeSender } from '../../lib/messageConfig.js';
import axios from 'axios';

export default {
    command: 'alive',
    aliases: ['status', 'bot', 'health'],
    category: 'general',
    description: 'Check bot status with video note',
    usage: '.alive',
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId, channelInfo } = context;
        
        // Video URL
        const videoUrl = 'https://files.catbox.moe/bjwuu3.mp4';
        
        try {
            // Send loading reaction
            await sock.sendMessage(chatId, { react: { text: '⏳', key: message.key } });

            // Download the video
            const response = await axios({
                method: 'get',
                url: videoUrl,
                responseType: 'arraybuffer'
            });
            
            const buffer = Buffer.from(response.data);

            // Send as video note only - NO text
            await sock.sendMessage(chatId, {
                video: buffer,
                ptv: true,
                ...channelInfo
            }, { quoted: fakeSender });

        } catch (error) {
            console.error('Alive PTV Error:', error);
            // Silent fail - no error message sent to user
        }
    }
};