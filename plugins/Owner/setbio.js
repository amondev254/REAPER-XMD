import store from '../../lib/lightweight_store.js';

let autoBioInterval = null;

async function updateAutoBio(sock) {
    try {
        const autoBioSettings = await store.getSetting('global', 'autoBio');
        if (!autoBioSettings?.enabled) return;

        // Get current time
        const now = new Date();
        const timeString = now.toLocaleString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
        });
        const dateString = now.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });

        // Create bio with bot name and time
        let bio;
        if (autoBioSettings.customBio) {
            bio = autoBioSettings.customBio
                .replace('{time}', timeString)
                .replace('{date}', dateString)
                .replace('{bot}', 'ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻');
        } else {
            bio = `⏰ ${timeString} | ${dateString}\n\n💎 ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻`;
        }

        // Truncate if too long (WhatsApp bio limit is 139 characters)
        if (bio.length > 139) {
            bio = `${bio.substring(0, 136)}...`;
        }

        await sock.updateProfileStatus(bio);
        console.log(`✅ Bio updated: ${bio}`);

    } catch (error) {
        console.error('AutoBio update error:', error);
    }
}

export function startAutoBio(sock) {
    if (autoBioInterval) return;
    
    // Initial update
    updateAutoBio(sock);
    
    // Update every 30 seconds (shorter interval for time accuracy)
    autoBioInterval = setInterval(() => {
        updateAutoBio(sock);
    }, 30 * 1000);
}

function stopAutoBio() {
    if (autoBioInterval) {
        clearInterval(autoBioInterval);
        autoBioInterval = null;
    }
}

export default {
    command: 'setbio',
    aliases: ['autobio', 'bio'],
    category: 'owner',
    description: 'Set WhatsApp bio with bot name and time',
    usage: '.setbio <on|off|set|reset>',
    ownerOnly: true,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const action = args[0]?.toLowerCase();

        try {
            const autoBioSettings = await store.getSetting('global', 'autoBio') || { 
                enabled: false, 
                customBio: null 
            };

            // Get current time for preview
            const now = new Date();
            const timeString = now.toLocaleString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true
            });
            const dateString = now.toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });

            if (!action) {
                return await sock.sendMessage(chatId, {
                    text: `*📝 AUTO BIO SETTINGS*\n\n` +
                        `*Status:* ${autoBioSettings.enabled ? '✅ Enabled' : '❌ Disabled'}\n` +
                        `*Custom Bio:* ${autoBioSettings.customBio ? 'Set' : 'Default'}\n` +
                        `*Update Interval:* Every 30 seconds\n\n` +
                        `*Current Bio Preview:*\n${autoBioSettings.customBio ? 
                            autoBioSettings.customBio
                                .replace('{time}', timeString)
                                .replace('{date}', dateString)
                                .replace('{bot}', 'ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻') 
                            : `⏰ ${timeString} | ${dateString}\n\n💎 ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻`}\n\n` +
                        `*Commands:*\n` +
                        `• \`.setbio on\` - Enable auto bio\n` +
                        `• \`.setbio off\` - Disable auto bio\n` +
                        `• \`.setbio set <text>\` - Set custom bio\n` +
                        `• \`.setbio reset\` - Reset to default bio\n\n` +
                        `*Placeholders:*\n` +
                        `• \\{time\\} - Current time (e.g., 02:30 PM)\n` +
                        `• \\{date\\} - Current date (e.g., Mon, Dec 25, 2023)\n` +
                        `• \\{bot\\} - Bot name (ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻)\n\n` +
                        `*Example Custom Bio:*\nBot: {bot}\nTime: {time}\nDate: {date}`
                }, { quoted: message });
            }

            if (action === 'on') {
                if (autoBioSettings.enabled) {
                    return await sock.sendMessage(chatId, {
                        text: '⚠️ *Auto bio is already enabled*'
                    }, { quoted: message });
                }

                autoBioSettings.enabled = true;
                await store.saveSetting('global', 'autoBio', autoBioSettings);
                startAutoBio(sock);

                return await sock.sendMessage(chatId, {
                    text: `✅ *Auto bio enabled!*\n\nYour bio will now update every 30 seconds with the current time and bot name.\n\n*Current bio:*\n${autoBioSettings.customBio ? 
                        autoBioSettings.customBio
                            .replace('{time}', timeString)
                            .replace('{date}', dateString)
                            .replace('{bot}', 'ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻') 
                        : `⏰ ${timeString} | ${dateString}\n\n💎 ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻`}`
                }, { quoted: message });
            }

            if (action === 'off') {
                if (!autoBioSettings.enabled) {
                    return await sock.sendMessage(chatId, {
                        text: '⚠️ *Auto bio is already disabled*'
                    }, { quoted: message });
                }

                autoBioSettings.enabled = false;
                await store.saveSetting('global', 'autoBio', autoBioSettings);
                stopAutoBio();

                return await sock.sendMessage(chatId, {
                    text: '❌ *Auto bio disabled!*\n\nYour bio will no longer auto-update.'
                }, { quoted: message });
            }

            if (action === 'set') {
                let customBio = null;
                const quoted = message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

                if (quoted) {
                    customBio = quoted.conversation ||
                        quoted.extendedTextMessage?.text ||
                        null;
                } else {
                    customBio = args.slice(1).join(' ').trim();
                }

                if (!customBio) {
                    return await sock.sendMessage(chatId, {
                        text: `❌ *Please provide bio text!*\n\n*Usage:*\n• \`.setbio set Your bio here with {time}\`\n• Reply to a message with \`.setbio set\`\n\n*Placeholders:*\n• \\{time\\} - Current time\n• \\{date\\} - Current date\n• \\{bot\\} - Bot name\n\n*Example:*\n\`.setbio set Bot: {bot} | Time: {time}\``
                    }, { quoted: message });
                }

                autoBioSettings.customBio = customBio;
                await store.saveSetting('global', 'autoBio', autoBioSettings);

                if (autoBioSettings.enabled) {
                    await updateAutoBio(sock);
                }

                const preview = customBio
                    .replace('{time}', timeString)
                    .replace('{date}', dateString)
                    .replace('{bot}', 'ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻');

                return await sock.sendMessage(chatId, {
                    text: `✅ *Custom bio set!*\n\n*Your bio template:*\n${customBio}\n\n*Preview with current time:*\n${preview}\n\n${autoBioSettings.enabled ? '✅ Auto bio is enabled - Bio updated!' : '⚠️ Auto bio is disabled - Use `.setbio on` to enable'}`
                }, { quoted: message });
            }

            if (action === 'reset') {
                autoBioSettings.customBio = null;
                await store.saveSetting('global', 'autoBio', autoBioSettings);

                if (autoBioSettings.enabled) {
                    await updateAutoBio(sock);
                }

                return await sock.sendMessage(chatId, {
                    text: `✅ *Bio reset to default!*\n\n*Default bio:*\n⏰ ${timeString} | ${dateString}\n\n💎 ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻`
                }, { quoted: message });
            }

            return await sock.sendMessage(chatId, {
                text: '❌ *Invalid command!*\n\nUse `.setbio` to see available options.'
            }, { quoted: message });

        } catch (error) {
            console.error('SetBio Error:', error);
            await sock.sendMessage(chatId, {
                text: `❌ *Error:* ${error.message}`
            }, { quoted: message });
        }
    },
    startAutoBio,
    stopAutoBio,
    updateAutoBio
};