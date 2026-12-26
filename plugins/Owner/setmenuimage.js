/**
 * SetMenuImage Command - Owner only
 * Set/change the menu image by replying to an image or sticker
 */

import config from '../../config.js';
import fs from 'fs';
import path from 'path';
import { downloadMediaMessage } from '@whiskeysockets/baileys';

export default {
    command: 'setmenuimage',
    aliases: ['setmenuimg', 'changemenuimage', 'setthumb'],
    category: 'owner',
    description: 'Set or change the menu image (reply to image/sticker)',
    usage: '.setmenuimage (reply to image/sticker)',
    ownerOnly: true,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        
        try {
            // Check if message is a reply
            const ctx = message.message?.extendedTextMessage?.contextInfo;
            if (!ctx?.quotedMessage) {
                return sock.sendMessage(chatId, {
                    text: '📷 *Please reply to an image or sticker* to set it as the menu image.\n\n' +
                          `📌 *Usage:* Reply to an image/sticker with: ${config.prefixes[0]}setmenuimage`
                }, { quoted: message });
            }
            
            const quotedMsg = ctx.quotedMessage;
            const imageMsg = quotedMsg.imageMessage || quotedMsg.stickerMessage;
            
            if (!imageMsg) {
                return sock.sendMessage(chatId, {
                    text: '❌ The replied message must be an *image* or *sticker*.'
                }, { quoted: message });
            }
            
            // Download the media
            const targetMessage = {
                key: {
                    remoteJid: chatId,
                    id: ctx.stanzaId,
                    participant: ctx.participant,
                },
                message: quotedMsg,
            };
            
            // Show loading status
            await sock.sendMessage(chatId, {
                text: '⏳ *Downloading image...*'
            }, { quoted: message });
            
            const mediaBuffer = await downloadMediaMessage(
                targetMessage,
                'buffer',
                {},
                { 
                    logger: undefined, 
                    reuploadRequest: sock.updateMediaMessage 
                }
            );
            
            if (!mediaBuffer) {
                return sock.sendMessage(chatId, {
                    text: '❌ Failed to download the image. Please try again.'
                }, { quoted: message });
            }
            
            // Convert to JPEG if needed
            let finalBuffer = mediaBuffer;
            try {
                const sharp = await import('sharp');
                
                if (quotedMsg.stickerMessage) {
                    // Convert sticker (webp) to JPEG
                    finalBuffer = await sharp.default(mediaBuffer)
                        .jpeg({ quality: 90 })
                        .toBuffer();
                } else if (imageMsg.mimetype && !imageMsg.mimetype.includes('jpeg') && !imageMsg.mimetype.includes('jpg')) {
                    // Convert other formats to JPEG
                    finalBuffer = await sharp.default(mediaBuffer)
                        .jpeg({ quality: 90 })
                        .toBuffer();
                }
            } catch (sharpError) {
                // If sharp is not available, use the buffer as is
                console.warn('Sharp not available, using raw buffer:', sharpError.message);
            }
            
            // Save to assets/thumb.png
            const imagePath = path.join(process.cwd(), 'assets/thumb.png');
            const assetsDir = path.join(process.cwd(), 'assets');
            
            // Create assets directory if it doesn't exist
            if (!fs.existsSync(assetsDir)) {
                fs.mkdirSync(assetsDir, { recursive: true });
            }
            
            // Delete old image if exists
            if (fs.existsSync(imagePath)) {
                try {
                    fs.unlinkSync(imagePath);
                } catch (e) {
                    console.warn('Could not delete old menu image:', e);
                }
            }
            
            // Write new image
            fs.writeFileSync(imagePath, finalBuffer);
            
            // Send success message with preview
            await sock.sendMessage(chatId, {
                image: { url: imagePath },
                caption: '✅ *Menu image updated successfully!*\n\n' +
                         '📸 New menu image is now active.\n' +
                         '📌 Use *menu* command to see the new image.'
            }, { quoted: message });
            
        } catch (error) {
            console.error('SetMenuImage command error:', error);
            await sock.sendMessage(chatId, {
                text: `❌ Failed to set menu image: ${error.message}`
            }, { quoted: message });
        }
    }
};