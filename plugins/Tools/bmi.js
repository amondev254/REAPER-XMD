import config from '../../config.js';
const box = (title, body) => `╭❖✦〔 ${title} 〕✦❖\n${String(body).split('\n').map(l => `▸ ${l}`).join('\n')}\n╰✦❖━━━━━━━━━━━━━━━\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ${config.botName} ・ AMON-BAILEYS`;
export default {
    command: 'bmi', aliases: ['bodyindex'], category: 'tools',
    description: 'Calculate BMI from weight (kg) and height (cm)', usage: '.bmi 65 170',
    async handler(sock, message, args, context) {
        const chatId = context.chatId;
        const nums = args.join(' ').match(/\d+(?:\.\d+)?/g) || [];
        if (nums.length < 2) return await sock.sendMessage(chatId, { text: box('BMI', 'Usage: .bmi <weight kg> <height cm>\nExample: .bmi 65 170') }, { quoted: message });
        const weight = parseFloat(nums[0]);
        const heightCm = parseFloat(nums[1]);
        if (!weight || !heightCm || heightCm < 50 || weight < 10) return await sock.sendMessage(chatId, { text: box('BMI', 'Please give a real weight and height.') }, { quoted: message });
        const h = heightCm / 100;
        const bmi = weight / (h * h);
        const cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal weight' : bmi < 30 ? 'Overweight' : 'Obese';
        await sock.sendMessage(chatId, { text: box('BMI', `⚖️ Weight: ${weight} kg\n📏 Height: ${heightCm} cm\n📊 BMI: ${bmi.toFixed(1)}\n🏷️ Category: ${cat}`) }, { quoted: message });
    }
};
