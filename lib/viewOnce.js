// lib/viewOnce.js
// View-once helpers. Ported from AMON-XMD and improved with the arrival cache
// idea from KnightBot-Mini. Works with viewOnceMessage, V2, V2Extension and
// media flagged viewOnce: true.
export const VO_KEYS = ['viewOnceMessageV2Extension', 'viewOnceMessageV2', 'viewOnceMessage'];
const MEDIA_KEYS = {
    image: ['imageMessage', 'imageMessageV2', 'imageMessageV1'],
    video: ['videoMessage', 'videoMessageV2', 'videoMessageV1', 'ptvMessage'],
    audio: ['audioMessage', 'audioMessageV2', 'audioMessageV1']
};

export function unwrapViewOnce(msg) {
    if (!msg) return null;
    if (msg.ephemeralMessage?.message) {
        const inner = unwrapViewOnce(msg.ephemeralMessage.message);
        if (inner) return inner;
    }
    if (msg.documentWithCaptionMessage?.message) {
        const inner = unwrapViewOnce(msg.documentWithCaptionMessage.message);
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

export function isViewOnceMessage(raw) {
    if (!raw) return false;
    for (const k of VO_KEYS) {
        if (raw[k]?.message) return true;
    }
    if (raw.ephemeralMessage?.message) return isViewOnceMessage(raw.ephemeralMessage.message);
    const inner = unwrapViewOnce(raw);
    for (const keys of Object.values(MEDIA_KEYS)) {
        for (const f of keys) {
            if (inner?.[f]?.viewOnce === true) return true;
        }
    }
    return false;
}

export function mediaKind(inner) {
    if (!inner) return null;
    for (const [kind, keys] of Object.entries(MEDIA_KEYS)) {
        for (const f of keys) {
            if (inner[f]) return kind === 'video' && f === 'ptvMessage' ? 'ptv' : kind;
        }
    }
    return null;
}

function pickMedia(inner, kind) {
    if (!inner || !kind) return null;
    const keys = MEDIA_KEYS[kind === 'ptv' ? 'video' : kind] || [];
    for (const f of keys) {
        if (inner[f]) return inner[f];
    }
    return null;
}

export function hasMediaKeys(media) {
    return !!(media && (media.url || media.directPath || media.mediaKey));
}

export function getMediaFromMessage(rawMessage) {
    const inner = unwrapViewOnce(rawMessage);
    const kind = mediaKind(inner);
    if (!kind) return { kind: null, media: null, inner };
    return { kind, media: pickMedia(inner, kind), inner };
}

function getContextInfo(message) {
    const msg = message?.message || {};
    for (const val of Object.values(msg)) {
        if (!val || typeof val !== 'object') continue;
        if (val.contextInfo) return val.contextInfo;
        if (val.message?.contextInfo) return val.message.contextInfo;
    }
    return message?.msg?.contextInfo || {};
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function downloadWithRetry(sock, mediaMessage, tries = 3) {
    let lastErr = null;
    for (let i = 1; i <= tries; i++) {
        try {
            let buffer = null;
            if (typeof sock.downloadMediaMessage === 'function') {
                buffer = await sock.downloadMediaMessage(mediaMessage);
            }
            if ((!buffer || !buffer.length) && typeof sock.updateMediaMessage === 'function') {
                try {
                    await sock.updateMediaMessage(mediaMessage);
                    buffer = await sock.downloadMediaMessage(mediaMessage);
                } catch { /* ignore */ }
            }
            if (buffer && buffer.length) return buffer;
        }
        catch (e) {
            lastErr = e;
        }
        if (i < tries) await sleep(1000 * i);
    }
    if (lastErr) throw lastErr;
    return null;
}

export async function downloadMedia(sock, mediaMessage) {
    if (!mediaMessage || !hasMediaKeys(mediaMessage)) return null;
    try {
        return await downloadWithRetry(sock, mediaMessage);
    }
    catch {
        return null;
    }
}

// Arrival cache: save the media the moment a view-once arrives, by stanza id.
export function cacheArrival(sock, id, buffer, type, mimetype, caption) {
    try {
        if (!sock || !id || !buffer || !buffer.length) return;
        if (!sock.viewOnceCache) sock.viewOnceCache = new Map();
        sock.viewOnceCache.set(String(id), {
            buffer,
            kind: type === 'ptv' ? 'video' : type,
            mimetype: mimetype || undefined,
            caption: caption || '',
            ts: Date.now()
        });
        while (sock.viewOnceCache.size > 100) sock.viewOnceCache.delete(sock.viewOnceCache.keys().next().value);
    }
    catch { /* ignore */ }
}

function getArrival(sock, stanzaId) {
    try {
        if (!sock?.viewOnceCache || !stanzaId) return null;
        const hit = sock.viewOnceCache.get(String(stanzaId));
        if (!hit) return null;
        if (Date.now() - (hit.ts || 0) > 24 * 60 * 60 * 1000) {
            sock.viewOnceCache.delete(String(stanzaId));
            return null;
        }
        return hit;
    }
    catch { return null; }
}

// Turn @lid into a phone display number when we have the mapping.
export function senderNumber(jid, sock = null) {
    if (!jid) return 'Unknown';
    const raw = String(jid).split('@')[0].split(':')[0];
    if (String(jid).endsWith('@lid')) {
        const mapped = globalThis.lidPhoneCache?.get(raw);
        if (mapped) return String(mapped).replace(/\D/g, '');
    }
    return raw || 'Unknown';
}

// Try quoted message keys, the arrival cache, the stored message, then the
// sender copy kept by handleViewOnce.
export async function downloadQuotedViewOnce(sock, message, quotedMessage) {
    const ctx = getContextInfo(message);
    const quoted = quotedMessage || ctx.quotedMessage || null;
    const fromCtx = getMediaFromMessage(quoted);
    let kind = fromCtx.kind;
    let media = fromCtx.media;
    let buffer = null;

    const cached = getArrival(sock, ctx.stanzaId);
    if (cached?.buffer?.length) {
        return {
            buffer: cached.buffer,
            kind: cached.kind || kind,
            media: { ...(media || {}), mimetype: cached.mimetype || media?.mimetype },
            quotedSender: ctx.participant || null
        };
    }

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

    if (!buffer && sock.viewOnceHandler?.downloadSenderCopy) {
        try {
            const got = await sock.viewOnceHandler.downloadSenderCopy(ctx.participant || '', kind);
            if (got?.buffer?.length) {
                buffer = got.buffer;
                if (got.mimetype) media = { ...(media || {}), mimetype: got.mimetype };
                if (got.type) kind = got.type === 'ptv' ? 'video' : got.type;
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
    if (kind === 'video' || kind === 'ptv') {
        return sock.sendMessage(destJid, { video: buffer, caption, mentions }, opts);
    }
    const mime = media?.mimetype || 'audio/ogg; codecs=opus';
    const isPtt = media?.ptt !== false;
    await sock.sendMessage(destJid, { audio: buffer, ptt: isPtt, mimetype: mime }, opts);
    if (caption) await sock.sendMessage(destJid, { text: caption, mentions }, opts);
    return true;
}

export default { VO_KEYS, unwrapViewOnce, isViewOnceMessage, mediaKind, hasMediaKeys, getMediaFromMessage, downloadMedia, downloadQuotedViewOnce, sendViewOnce, cacheArrival, senderNumber };
