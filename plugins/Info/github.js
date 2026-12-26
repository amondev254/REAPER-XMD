import moment from 'moment-timezone';
import fs from 'fs';
import path from 'path';
import { fakeSender } from '../../lib/messageConfig.js';
import config from '../../config.js';

export default {
    command: 'script',
    aliases: ['repo', 'sc'],
    category: 'info',
    description: 'Get information about the REAPER-XMD GitHub repository',
    usage: '.script',
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId } = context;
        
        // Newsletter forward info
        const forwardInfo = {
            forwardingScore: 999,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
                newsletterJid: '120363412640750582@newsletter',
                newsletterName: 'ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻',
                serverMessageId: -1
            }
        };
        
        try {
            const res = await fetch('https://api.github.com/repos/AmonTech1/REAPER-XMD');
            if (!res.ok) throw new Error('Error fetching repository data');
            
            const json = await res.json();
            
            const lastUpdated = moment(json.updated_at).format('DD/MM/YY - HH:mm:ss');
            const createdAt = moment(json.created_at).format('DD/MM/YY');
            const now = moment();
            const created = moment(json.created_at);
            const daysOld = now.diff(created, 'days');
            
            const txt = `╭━━━ ⟮ ${config.botName || '★彡 [ ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻 ] 彡★'} ⟯━━━━━━┈⊷
┃│ 📂 *REPOSITORY INFO*
┃│
┃│ 📛 *Name:* ${json.name}
┃│ 📝 *Description:* ${json.description || 'No description'}
┃│
┃│ ⭐ *Stars:* ${json.stargazers_count.toLocaleString()}
┃│ 🍴 *Forks:* ${json.forks_count.toLocaleString()}
┃│ 👁️ *Watchers:* ${json.watchers_count.toLocaleString()}
┃│
┃│ 📦 *Size:* ${(json.size / 1024).toFixed(2)} MB
┃│ 🐛 *Issues:* ${json.open_issues_count}
┃│ 👤 *Owner:* ${json.owner?.login || 'Unknown'}
┃│
┃│ 📅 *Created:* ${createdAt} (${daysOld} days ago)
┃│ 🔄 *Updated:* ${lastUpdated}
┃│
┃│━━━━━━ 🔗 QUICK LINKS ━━━━━━
┃│ 🌐 *Pair Code:* https://reaper-xmd-session.zone.id
┃│ 📂 *GitHub:* ${json.html_url}
┃│ 🎥 *YouTube:* https://youtu.be/4gin4VwM7Lg?si=YMCAqDe9H344VA_w
┃│
┃│━━━━━━ 💡 TIPS ━━━━━━
┃│ ⭐ Star & 🍴 Fork this repo!
┃│ 🔔 Watch for updates!
┃│ 📢 Share with friends!
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${config.botName || 'REAPER-XMD'}_`;

            const imgPath = path.join(process.cwd(), 'assets/thumb.png');
            const imgBuffer = fs.existsSync(imgPath) ? fs.readFileSync(imgPath) : null;
            
            // Create interactive buttons
            const buttons = [
                { 
                    buttonId: 'repo', 
                    buttonText: { displayText: '📂 GitHub' }, 
                    type: 1 
                },
                { 
                    buttonId: 'pair', 
                    buttonText: { displayText: '🔑 Pair Code' }, 
                    type: 1 
                },
                { 
                    buttonId: 'yt', 
                    buttonText: { displayText: '🎥 YouTube' }, 
                    type: 1 
                }
            ];
            
            // Create button response handlers
            const buttonHandler = async (buttonMsg) => {
                const selectedButton = buttonMsg.selectedButtonId;
                if (selectedButton === 'repo') {
                    await sock.sendMessage(chatId, {
                        text: `📂 *GitHub Repository*\n\n${json.html_url}`,
                        contextInfo: forwardInfo
                    }, { quoted: message });
                } else if (selectedButton === 'pair') {
                    await sock.sendMessage(chatId, {
                        text: `🔑 *Pair Code Website*\n\nhttps://reaper-xmd-session.zone.id\n\nEnter your WhatsApp number to get a pairing code.`,
                        contextInfo: forwardInfo
                    }, { quoted: message });
                } else if (selectedButton === 'yt') {
                    await sock.sendMessage(chatId, {
                        text: `🎥 *YouTube Tutorial*\n\nhttps://youtu.be/4gin4VwM7Lg?si=YMCAqDe9H344VA_w`,
                        contextInfo: forwardInfo
                    }, { quoted: message });
                }
            };
            
            // Send with buttons
            const msg = await sock.sendMessage(chatId, {
                image: imgBuffer || undefined,
                caption: txt,
                contextInfo: forwardInfo,
                footer: 'REAPER-XMD',
                buttons: buttons,
                headerType: 1
            }, { quoted: message || fakeSender });
            
            // If using interactive buttons, set up listener
            if (sock.ev) {
                sock.ev.on('messages.upsert', async (update) => {
                    const msgUpdate = update.messages[0];
                    if (msgUpdate.message?.interactiveResponseMessage) {
                        await buttonHandler(msgUpdate.message.interactiveResponseMessage);
                    }
                });
            }
            
        } catch (error) {
            console.error('Error in script command:', error);
            await sock.sendMessage(chatId, { 
                text: '❌ Error fetching repository information.',
                contextInfo: forwardInfo
            }, { quoted: message || fakeSender });
        }
    }
};