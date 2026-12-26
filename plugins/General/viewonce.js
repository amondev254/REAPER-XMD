import config from '../../config.js';
import { downloadQuotedViewOnce, sendViewOnce } from '../../lib/viewOnce.js';

function box(title, body) {
    const lines = String(body).split('\n').map(l => l.startsWith('┃') || l.startsWith('▸') ? l : `▸ ${l}`).join('\n');
    return `╭━━━ ⟮ ⚡ ${config.botName} ⟯━━━━━━┈⊷\n┃ ${title}\n${lines}\n╰━━━━━━━━━━━━━━━━━━┈⊷`;
}

export default {
    command: 'viewonce',
    aliases: ['vv', 'viewmedia', 'retrieve', 'rvo'],
    category: 'general',
    description: 'Reveal a view-once image, video or voice note (works with V2 view-once)',
    usage: '.vv (reply to a view-once message)',
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        try {
            const ctx = message.message?.extendedTextMessage?.contextInfo ||
                message.message?.imageMessage?.contextInfo ||
                message.message?.videoMessage?.contextInfo ||
                message.message?.contextInfo || {};
            if (!ctx.quotedMessage && !ctx.stanzaId) {
                return await sock.sendMessage(chatId, {
                    text: box('VIEW ONCE', 'Reply to a view-once image, video or voice note.')
                }, { quoted: message });
            }

            const { buffer, kind, media, quotedSender } = await downloadQuotedViewOnce(sock, message);

            if (!buffer) {
                // Last chance: saved copy from the view-once watcher
                try {
                    const copy = sock.viewOnceHandler?.downloadSenderCopy
                        ? await sock.viewOnceHandler.downloadSenderCopy(quotedSender || '', kind)
                        : null;
                    if (copy?.buffer?.length) {
                        const senderNum = String(quotedSender || '').split('@')[0].split(':')[0] || 'Unknown';
                        const caption = box('VIEW ONCE RETRIEVED', `▸ Sender: @${senderNum}\n▸ Chat: ${context.isGroup ? 'Group' : 'Private'}\n▸ Saved before it could disappear.`);
                        return await sendViewOnce(sock, chatId, copy.buffer, copy.type || kind, copy, caption, quotedSender ? [quotedSender] : [], message);
                    }
                }
                catch { /* ignore */ }
                return await sock.sendMessage(chatId, {
                    text: box('VIEW ONCE', 'Could not download this view-once.\n▸ WhatsApp may have removed the media.\n▸ Turn .antiviewonce ON before someone sends one, then use .vv to get the saved copy.')
                }, { quoted: message });
            }

            const senderNum = String(quotedSender || '').split('@')[0].split(':')[0] || 'Unknown';
            const caption = box('VIEW ONCE RETRIEVED', `▸ Sender: @${senderNum}\n▸ Chat: ${context.isGroup ? 'Group' : 'Private'}\n▸ Saved before it could disappear.`);
            await sendViewOnce(sock, chatId, buffer, kind, media, caption, quotedSender ? [quotedSender] : [], message);
            await sock.sendMessage(chatId, { react: { text: '✅', key: message.key } }).catch(() => { });
        }
        catch (error) {
            console.error('Error in viewonceCommand:', error);
            await sock.sendMessage(chatId, {
                text: box('VIEW ONCE', `Failed to retrieve the view-once media.\n▸ ${String(error.message || error).slice(0, 80)}`)
            }, { quoted: message });
        }
    }
};
