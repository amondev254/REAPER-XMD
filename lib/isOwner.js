import { isSudo } from './index.js';

// The owner of REAPER-XMD is only the WhatsApp number linked to the bot session
// (the number that paired the bot), the same way AMON-XMD reads its owner.
let linkedJidCache = '';

function cleanJid(jid) {
    if (!jid)
        return '';
    return String(jid).split(':')[0].split('@')[0].replace(/\D/g, '');
}

function setLinkedJid(jid) {
    if (!jid) return;
    const num = cleanJid(jid);
    if (num && !String(jid).endsWith('@lid')) {
        linkedJidCache = `${num}@s.whatsapp.net`;
        globalThis.__reaperLinkedJid = linkedJidCache;
    }
}

function getLinkedJid(sock = null) {
    const raw = sock?.user?.id || globalThis.__reaperLinkedJid || linkedJidCache || '';
    if (!raw) return '';
    const num = cleanJid(raw);
    return num ? `${num}@s.whatsapp.net` : '';
}

function getLinkedNumber(sock = null) {
    return cleanJid(getLinkedJid(sock));
}

function numbersMatch(a, b) {
    const x = cleanJid(a);
    const y = cleanJid(b);
    if (!x || !y) return false;
    if (x === y) return true;
    return x.length >= 9 && y.length >= 9 && x.slice(-9) === y.slice(-9);
}

// True only for the linked number (or its LID copy).
function isLinkedOwner(senderId, sock = null) {
    if (!senderId) return false;
    if (numbersMatch(senderId, getLinkedJid(sock))) return true;
    const linkedLid = sock?.user?.lid || '';
    if (linkedLid && String(senderId).endsWith('@lid') && numbersMatch(senderId, linkedLid)) return true;
    return false;
}

/**
 * Owner or sudo user. Owner is the linked number only.
 */
async function isOwnerOrSudo(senderId, sock = null, chatId = null) {
    if (isLinkedOwner(senderId, sock)) {
        return true;
    }
    const isSudoUser = await isSudo(senderId);
    if (isSudoUser) {
        return true;
    }
    if (sock && chatId && chatId.endsWith('@g.us') && String(senderId).includes('@lid')) {
        try {
            const metadata = await sock.groupMetadata(chatId);
            const participants = metadata.participants || [];
            const participant = participants.find((p) => p.lid === senderId || p.id === senderId);
            if (participant) {
                if (isLinkedOwner(participant.id, sock) || await isSudo(participant.id)) {
                    return true;
                }
            }
        }
        catch (e) {
        }
    }
    return false;
}

/**
 * Only the linked number. Sudo users do not pass this check.
 */
function isOwnerOnly(senderId, sock = null) {
    return isLinkedOwner(senderId, sock);
}

async function getCleanName(jid, sock) {
    if (!jid)
        return 'Unknown';
    const cleanNumber = cleanJid(jid);
    try {
        if (sock) {
            const contact = await sock.onWhatsApp(jid);
            if (contact && contact[0] && contact[0].exists) {
                return cleanNumber;
            }
        }
    }
    catch (e) { }
    return cleanNumber;
}

export default isOwnerOrSudo;
export { isOwnerOnly, cleanJid, getCleanName, getLinkedJid, getLinkedNumber, setLinkedJid, isLinkedOwner };
