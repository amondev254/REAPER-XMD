import axios from 'axios';
import { fakeSender } from '../../lib/messageConfig.js';

const AI_APIS = [
    (q) => `https://mistral.stacktoy.workers.dev/?apikey=Suhail&text=${encodeURIComponent(q)}`,
    (q) => `https://llama.gtech-apiz.workers.dev/?apikey=Suhail&text=${encodeURIComponent(q)}`,
    (q) => `https://mistral.gtech-apiz.workers.dev/?apikey=Suhail&text=${encodeURIComponent(q)}`
];

const askAI = async (query) => {
    for (const apiUrl of AI_APIS) {
        try {
            const { data } = await axios.get(apiUrl(query), { timeout: 15000 });
            const response = data?.data?.response;
            if (response && typeof response === 'string' && response.trim()) {
                return response.trim();
            }
        }
        catch {
            continue;
        }
    }
    throw new Error('All AI APIs failed');
};

export default {
    command: 'mistral',
    aliases: ['mask'],
    category: 'ai',
    description: 'Ask a question to AI',
    usage: '.mistral <question>',
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId, prefix: contextPrefix } = context;
        const prefix = contextPrefix || '.';
        const query = args.join(' ').trim();
        
        if (!query) {
            await sock.sendMessage(chatId, { 
                text: `🤖 *AI Assistant*\n\nUsage: \`${prefix}mistral <your question>\`\nExample: \`${prefix}mistral explain quantum physics\`` 
            }, { quoted: fakeSender });
            return;
        }

        try {
            // Send reaction
            await sock.sendMessage(chatId, { 
                react: { text: '🤖', key: message.key } 
            });
            
            const answer = await askAI(query);
            
            // Split long messages if needed
            if (answer.length > 4096) {
                const parts = answer.match(/.{1,4096}/g) || [];
                for (const part of parts) {
                    await sock.sendMessage(chatId, { 
                        text: part 
                    }, { quoted: fakeSender });
                }
            } else {
                await sock.sendMessage(chatId, { 
                    text: answer 
                }, { quoted: fakeSender });
            }
            
        } catch (error) {
            console.error('AI Command Error:', error.message);
            await sock.sendMessage(chatId, { 
                text: '❌ Failed to get AI response. Please try again later.' 
            }, { quoted: fakeSender });
        }
    }
};