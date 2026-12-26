export default {
    command: 'kick',
    aliases: ['remove', 'fire', 'kickall'],
    category: 'admin',
    description: 'Remove user(s) from the group or kick all members',
    usage: '.kick @user or reply to message\n.kick all to remove all members (except admins and bot)',
    groupOnly: true,
    adminOnly: true,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const isBotAdmin = context.isBotAdmin;

        if (!isBotAdmin) {
            await sock.sendMessage(chatId, {
                text: '❌ *Please make the bot an admin first*'
            }, { quoted: message });
            return;
        }

        let usersToKick = [];
        let isKickAll = false;
        const metadata = await sock.groupMetadata(chatId);
        const participants = metadata.participants || [];

        // Check for kick all command
        if (args && args.length > 0 && args[0].toLowerCase() === 'all') {
            isKickAll = true;
            
            // Get bot ID for exclusion
            const botId = sock.user?.id || '';
            const botPhoneNumber = botId.includes(':') ? botId.split(':')[0] : (botId.includes('@') ? botId.split('@')[0] : botId);
            const botIdFormatted = `${botPhoneNumber}@s.whatsapp.net`;
            
            // Get admin IDs for exclusion
            const adminJids = participants
                .filter(p => p.admin === 'admin' || p.admin === 'superadmin')
                .map(p => p.id);
            
            // Get all non-admin, non-bot participants
            usersToKick = participants
                .filter(p => {
                    const isAdmin = adminJids.includes(p.id);
                    const isBot = p.id === botIdFormatted || p.id.includes(botPhoneNumber);
                    return !isAdmin && !isBot;
                })
                .map(p => p.id);
            
            if (usersToKick.length === 0) {
                await sock.sendMessage(chatId, {
                    text: '👥 *No members to kick*\nAll members are either admins or the bot.'
                }, { quoted: message });
                return;
            }
        } else {
            // Normal kick - get mentioned users or reply
            const mentionedJids = message.message?.extendedTextMessage?.contextInfo?.mentionedJid;
            
            if (mentionedJids && mentionedJids.length > 0) {
                usersToKick = mentionedJids;
            } else if (message.message?.extendedTextMessage?.contextInfo?.participant) {
                usersToKick = [message.message.extendedTextMessage.contextInfo.participant];
            }
            
            if (usersToKick.length === 0) {
                await sock.sendMessage(chatId, {
                    text: '❌ *Invalid Usage*\n\nCommands:\n`.kick @user` - Kick mentioned user\n`.kick all` - Kick all members (except admins & bot)\nReply to a message with `.kick` - Kick the replied user'
                }, { quoted: message });
                return;
            }
        }

        // Prevent kicking the bot
        const botId = sock.user?.id || '';
        const botPhoneNumber = botId.includes(':') ? botId.split(':')[0] : (botId.includes('@') ? botId.split('@')[0] : botId);
        
        const isTryingToKickBot = usersToKick.some((userId) => {
            const userPhoneNumber = userId.includes(':') ? userId.split(':')[0] : (userId.includes('@') ? userId.split('@')[0] : userId);
            return userPhoneNumber === botPhoneNumber || userId.includes(botPhoneNumber);
        });
        
        if (isTryingToKickBot) {
            await sock.sendMessage(chatId, {
                text: "❌ *I can't kick myself* 🤖"
            }, { quoted: message });
            return;
        }

        // Additional safety: Don't kick admins (just in case)
        const adminJids = participants
            .filter(p => p.admin === 'admin' || p.admin === 'superadmin')
            .map(p => p.id);
        
        const tryingToKickAdmin = usersToKick.some(userId => adminJids.includes(userId));
        if (tryingToKickAdmin && !isKickAll) {
            await sock.sendMessage(chatId, {
                text: "❌ *You can't kick an admin*"
            }, { quoted: message });
            return;
        }

        try {
            if (isKickAll) {
                // For kick all, we need to remove members in batches to avoid rate limiting
                const batchSize = 20; // WhatsApp allows up to 20 per batch
                let kickedCount = 0;
                
                await sock.sendMessage(chatId, {
                    text: `⏳ *Kicking ${usersToKick.length} members...*\nThis may take a few moments.`
                }, { quoted: message });

                for (let i = 0; i < usersToKick.length; i += batchSize) {
                    const batch = usersToKick.slice(i, i + batchSize);
                    try {
                        await sock.groupParticipantsUpdate(chatId, batch, "remove");
                        kickedCount += batch.length;
                    } catch (error) {
                        console.error('Error kicking batch:', error);
                        // Continue with next batch
                    }
                    
                    // Wait a bit between batches to avoid rate limiting
                    if (i + batchSize < usersToKick.length) {
                        await new Promise(resolve => setTimeout(resolve, 1000));
                    }
                }

                await sock.sendMessage(chatId, {
                    text: `🚫 *Mass Removal Complete*\n\n✅ Successfully removed: ${kickedCount} members\n❌ Failed: ${usersToKick.length - kickedCount} members\n\n*Note:* Admins and the bot were preserved.`
                }, { quoted: message });

            } else {
                // Normal kick - single or multiple mentioned users
                await sock.groupParticipantsUpdate(chatId, usersToKick, "remove");
                
                const usernames = await Promise.all(usersToKick.map(async (jid) => {
                    return `@${jid.split('@')[0]}`;
                }));

                await sock.sendMessage(chatId, {
                    text: `🚫 *User${usersToKick.length > 1 ? 's' : ''} Removed*\n\n${usernames.join(', ')} ${usersToKick.length > 1 ? 'have' : 'has'} been kicked from the group!`,
                    mentions: usersToKick
                }, { quoted: message });
            }

        } catch (error) {
            console.error('Error in kick command:', error);
            await sock.sendMessage(chatId, {
                text: `❌ *Failed to kick user(s)*\n\nError: ${error.message}\nMake sure the bot has sufficient permissions.`
            }, { quoted: message });
        }
    }
};