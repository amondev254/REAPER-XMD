// lib/viewOnce.js
// Shared view-once helpers, ported from AMON-XMD so .vv / .vv2 work on every format.

export const VO_KEYS = ['viewOnceMessageV2Extension', 'viewOnceMessageV2', 'viewOnceMessage'];

export function unwrapViewOnce(msg) {
    if (!msg) return null;
    if (msg.ephemeralMessage?.message) {
        const inner = unwrapViewOnce(msg.ephemeralMessage.message);
        if (inner) return inner;
    }
    for (const k of VO_KEYS) {
        if (msg[k]?.message) {
            const inner = unwrapViewOnce(msg[k].message);
            if (inner) return inner;
        }
    }
    return msg;
}

export function mediaKind(inner) {
    if (!inner) return null;
    if (inner.imageMessage) return 'image';
    if (inner.videoMessage) return 'video';
    if (inner.ptvMessage) return 'video';
    if (inner.audioMessage) return 'audio';
    return null;
}

export function hasMediaKeys(media) {
    return !!(media && (media.url || media.directPath || media.mediaKey));
}

export function getMediaFromMessage(rawMessage) {
    const inner = unwrapViewOnce(rawMessage);
    const kind = mediaKind(inner);
    if (!kind) return { kind: null, media: null, inner };
    const media = inner.imageMessage || inner.videoMessage || inner.ptvMessage || inner.audioMessage;
    return { kind, media, inner };
}

export async function downloadMedia(sock, mediaMessage) {
    if (!mediaMessage || !hasMediaKeys(mediaMessage)) return null;
    try {
        let buffer = null;
        if (typeof sock.downloadMediaMessage === 'function') {
            buffer = await sock.downloadMediaMessage(mediaMessage);
        }
        if ((!buffer || !buffer.length) && typeof sock.updateMediaMessage === 'function') {
            buffer = await sock.downloadMediaMessage(mediaMessage);
        }
        return buffer && buffer.length ? buffer : null;
    }
    catch {
        return null;
    }
}

// Try the quoted message first, then the full stored quoted message.
export async function downloadQuotedViewOnce(sock, message, quotedMessage) {
    const ctx = message?.message?.extendedTextMessage?.contextInfo ||
        message?.message?.imageMessage?.contextInfo ||
        message?.message?.videoMessage?.contextInfo ||
        message?.msg?.contextInfo || {};
    const quoted = quotedMessage || ctx.quotedMessage || null;
    const fromCtx = getMediaFromMessage(quoted);
    let kind = fromCtx.kind;
    let media = fromCtx.media;
    let buffer = null;

    if (media && hasMediaKeys(media)) {
        buffer = await downloadMedia(sock, media);
    }

    if (!buffer && typeof sock.loadMessage === 'function' && ctx.stanzaId) {
        try {
            const stored = await sock.loadMessage(message.key.remoteJid, ctx.stanzaId);
            if (stored?.message) {
                const fromStore = getMediaFromMessage(stored.message);
                if (fromStore.media && hasMediaKeys(fromStore.media)) {
                    buffer = await downloadMedia(sock, fromStore.media);
                    if (buffer) { kind = fromStore.kind; media = fromStore.media; }
                }
            }
        }
        catch { /* ignore */ }
    }

    return { buffer, kind, media, quotedSender: ctx.participant || null };
}

// Send retrieved media into a chat. Used by .vv and .vv2.
export async function sendViewOnce(sock, destJid, buffer, kind, media, caption, mentions = [], quoted = null) {
    const opts = quoted ? { quoted } : undefined;
    if (kind === 'image') {
        return sock.sendMessage(destJid, { image: buffer, caption, mentions }, opts);
    }
    if (kind === 'video') {
        return sock.sendMessage(destJid, { video: buffer, caption, mentions }, opts);
    }
    const mime = media?.mimetype || 'audio/ogg; codecs=opus';
    const isPtt = media?.ptt !== false;
    await sock.sendMessage(destJid, { audio: buffer, ptt: isPtt, mimetype: mime }, opts);
    if (caption) await sock.sendMessage(destJid, { text: caption, mentions }, opts);
    return true;
}

export default { unwrapViewOnce, mediaKind, hasMediaKeys, getMediaFromMessage, downloadMedia, downloadQuotedViewOnce, sendViewOnce };
