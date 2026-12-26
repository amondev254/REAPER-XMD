import config from '../../config.js';
import { downloadQuotedViewOnce, sendViewOnce } from '../../lib/viewOnce.js';

function box(title, body) {
    const lines = String(body).split('\n').map(l => l.startsWith('┃') || l.startsWith('▸') ? l : `▸ ${l}`).join('\n');
    return `╭━━━ ⟮ ⚡ ${config.botName} ⟯━━━━━━┈⊷\n┃ ${title}\n${lines}\n╰━━━━━━━━━━━━━━━━━━┈⊷`;
}

export default {
    command: 'vv2',
    aliases: ['vvx', 'viewonce2'],
    category: 'owner',
    description: 'Owner only - reveal a quoted view-once and send it to your DM',
    usage: '.vv2 (reply to a view-once message)',
    ownerOnly: true,
    async handler(sock, message, args, context) {
        let botNumber = sock.user?.id || '';
        if (botNumber.includes(':')) botNumber = botNumber.split(':')[0] + '@s.whatsapp.net';
        const chatId = context.chatId || message.key.remoteJid;

        try {
            const ctx = message.message?.extendedTextMessage?.contextInfo ||
                message.message?.imageMessage?.contextInfo ||
                message.message?.videoMessage?.contextInfo ||
                message.message?.contextInfo || {};
            if (!ctx.quotedMessage && !ctx.stanzaId) {
                return await sock.sendMessage(chatId, {
                    text: box('VIEW ONCE 2', 'Reply to a view-once image, video or voice note first.')
                }, { quoted: message });
            }

            let { buffer, kind, media, quotedSender } = await downloadQuotedViewOnce(sock, message);
            if (!buffer) {
                // Last chance: the saved sender copy kept by handleViewOnce
                try {
                    const copy = sock.viewOnceHandler?.downloadSenderCopy
                        ? await sock.viewOnceHandler.downloadSenderCopy(quotedSender || '', kind)
                        : null;
                    if (copy?.buffer?.length) {
                        buffer = copy.buffer;
                        media = { ...(media || {}), mimetype: copy.mimetype || media?.mimetype };
                        kind = copy.type === 'ptv' ? 'video' : (copy.type || kind);
                    }
                }
                catch { /* ignore */ }
            }
            if (!buffer) {
                return await sock.sendMessage(chatId, {
                    text: box('VIEW ONCE 2', 'Could not download this view-once.\n▸ Reply to the view-once quickly, or turn .antiviewonce ON before one is sent.')
                }, { quoted: message });
            }

            const senderNum = String(quotedSender || '').split('@')[0].split(':')[0] || 'Unknown';
            const caption = box('VIEW ONCE RETRIEVED', `▸ Sender: @${senderNum}\n▸ Chat: ${context.isGroup ? 'Group' : 'DM'}\n▸ Sent to bot DM.`);
            await sendViewOnce(sock, botNumber, buffer, kind, media, caption, quotedSender ? [quotedSender] : []);
            await sock.sendMessage(chatId, {
                text: box('VIEW ONCE 2', 'Done. I sent the media to your bot DM. ✅')
            }, { quoted: message });
            await sock.sendMessage(chatId, { react: { text: '✅', key: message.key } }).catch(() => { });
        }
        catch (error) {
            console.error('Error in vv2:', error);
            await sock.sendMessage(chatId, {
                text: box('VIEW ONCE 2', `Something broke. Please try again.\n▸ ${String(error.message || error).slice(0, 80)}`)
            }, { quoted: message });
        }
    }
};
