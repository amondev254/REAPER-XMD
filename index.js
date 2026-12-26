import 'dotenv/config';

import fs, { existsSync, mkdirSync, rmSync } from 'fs';
import path, { dirname } from 'path';
import chalk from 'chalk';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
import { smsg } from './lib/myfunc.js';
import { compileAll } from './lib/compile.js';
import makeWASocket, {
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion,
    Browsers,
    jidDecode,
    jidNormalizedUser,
    handleViewOnce,
    delay
} from '@whiskeysockets/baileys';
import NodeCache from 'node-cache';
import pino from 'pino';
import config from './config.js';
import store from './lib/lightweight_store.js';
import database from './lib/database.js';
import { server, PORT } from './lib/server.js';
import { printLog } from './lib/print.js';
import { writeErrorLog } from './lib/logger.js';
import { handleMessages, handleGroupParticipantUpdate, handleStatus, handleCall } from './lib/messageHandler.js';
import commandHandler from './lib/commandHandler.js';
import { requestPairingWithPrompt } from './lib/pairingPrompt.js';
import { loadSessionFromSources, markCurrentSessionDead } from './lib/sessionLoader.js';
import { resolveJidFromLid, resolveSenderJid, cachePair } from './lib/lidResolver.js';
import { getSetting, setSetting } from './lib/settingsStore.js';
import { setLinkedJid } from './lib/isOwner.js';
import { cacheArrival } from './lib/viewOnce.js';

// ============ Store ============
store.readFromFile();
setInterval(() => store.writeToFile(), config.storeWriteInterval || 10000);

// ============ Data defaults ============
const DATA_DEFAULTS = {
    'owner.json': [],
    'banned.json': [],
    'premium.json': [],
    'warnings.json': {},
    'notes.json': {},
    'autoAi.json': {},
    'messageCount.json': { isPublic: true, messageCount: {} },
    'userGroupData.json': { users: [], groups: [], antilink: {}, antibadword: {}, warnings: {}, sudo: [], welcome: {}, goodbye: {}, chatbot: {}, autoReaction: false },
    'autoStatus.json': { enabled: false },
    'autoread.json': { enabled: false },
    'autotyping.json': { enabled: false },
    'pmblocker.json': { enabled: false },
    'anticall.json': { enabled: false },
    'stealthMode.json': { enabled: false },
    'autoBio.json': { enabled: false, customBio: null },
    'autoReaction.json': { enabled: false },
    'antidelete.json': { enabled: false },
    'antilink.json': {},
    'antibadword.json': {},
};

fs.mkdirSync('./data', { recursive: true });
for (const [file, def] of Object.entries(DATA_DEFAULTS)) {
    const fp = `./data/${file}`;
    if (!fs.existsSync(fp)) fs.writeFileSync(fp, JSON.stringify(def, null, 2));
}

// ============ Branding ============
global.botname = config.botName || 'REAPER-XMD';
global.themeemoji = '⚡';

const SESSION_PATH = path.join(__dirname, 'session');
const pairingCode = !process.argv.includes('--qr-code');
const useMobile = process.argv.includes('--mobile');

// ============ LID mapping (same idea as AMON-XMD) ============
const lidPhoneCache = new Map();
const phoneLidCache = new Map();
const MAX_LID_CACHE = 20000;
const _cap = (map) => { if (map.size > MAX_LID_CACHE) map.delete(map.keys().next().value); };

function cacheLidPhone(lidNum, phoneNum) {
    if (!lidNum || !phoneNum || lidNum === phoneNum) return;
    if (lidPhoneCache.get(lidNum) === phoneNum) return;
    lidPhoneCache.set(lidNum, phoneNum);
    phoneLidCache.set(phoneNum, lidNum);
    _cap(lidPhoneCache);
    _cap(phoneLidCache);
}

globalThis.lidPhoneCache = lidPhoneCache;
globalThis.phoneLidCache = phoneLidCache;
globalThis.cacheLidPhone = cacheLidPhone;
globalThis.resolvePhoneFromLid = (jid) => {
    if (!jid) return null;
    const lidNum = String(jid).split('@')[0].split(':')[0].replace(/\D/g, '');
    if (!lidNum) return null;
    const cached = lidPhoneCache.get(lidNum);
    if (cached) return cached;
    const resolved = resolveJidFromLid(String(jid).endsWith('@lid') ? jid : `${lidNum}@lid`, null);
    if (resolved) {
        const num = String(resolved).split('@')[0].replace(/\D/g, '');
        if (num && num !== lidNum) { cacheLidPhone(lidNum, num); return num; }
    }
    return null;
};
globalThis.resolvePhoneFromLidAsync = async (jid) => {
    if (!jid) return null;
    const lidNum = String(jid).split('@')[0].split(':')[0].replace(/\D/g, '');
    const cached = lidPhoneCache.get(lidNum);
    if (cached) return cached;
    try {
        const pn = await currentSock?.signalRepository?.lidMapping?.getPNForLID?.(jid.endsWith('@lid') ? jid : `${lidNum}@lid`);
        if (pn) {
            const num = String(pn).split('@')[0].split(':')[0].replace(/\D/g, '');
            if (num.length >= 7 && num !== lidNum) { cacheLidPhone(lidNum, num); return num; }
        }
    }
    catch { /* ignore */ }
    return null;
};

// ============ Runtime state ============
let currentSock = null;
let reconnectAttempts = 0;
let reconnectTimer = null;
let isStarting = false;
let isShuttingDown = false;
let startMessageSent = false;

function cleanupSessionFiles() {
    try {
        if (!fs.existsSync(SESSION_PATH)) return;
        for (const file of fs.readdirSync(SESSION_PATH)) {
            const fp = path.join(SESSION_PATH, file);
            if (file.endsWith('.tmp') || file.startsWith('tmp-') || file.endsWith('.temp')) {
                try { fs.rmSync(fp, { force: true }); } catch { /* ignore */ }
            }
        }
    }
    catch { /* ignore */ }
}
cleanupSessionFiles();
setInterval(cleanupSessionFiles, 24 * 60 * 60 * 1000);

// ============ Temp folder ============
const customTemp = path.join(process.cwd(), 'temp');
if (!fs.existsSync(customTemp)) fs.mkdirSync(customTemp, { recursive: true });
process.env.TMPDIR = customTemp;
process.env.TEMP = customTemp;
process.env.TMP = customTemp;
setInterval(() => {
    fs.readdir(customTemp, (err, files) => {
        if (err) return;
        for (const file of files) {
            const filePath = path.join(customTemp, file);
            fs.stat(filePath, (err2, stats) => {
                if (!err2 && Date.now() - stats.mtimeMs > 2 * 60 * 60 * 1000) {
                    fs.unlink(filePath, () => { /* ignore */ });
                }
            });
        }
    });
}, 30 * 60 * 1000);

// ============ Memory watchdog: prune, do not crash ============
setInterval(() => {
    try {
        const usedMB = Math.round(process.memoryUsage().rss / 1024 / 1024);
        if (usedMB > 600) {
            printLog('warning', `RAM high (${usedMB}MB). Pruning caches...`);
            try { store.prune?.(); } catch { /* ignore */ }
            try {
                if (lidPhoneCache.size > 5000) lidPhoneCache.clear();
                if (phoneLidCache.size > 5000) phoneLidCache.clear();
            } catch { /* ignore */ }
            if (global.gc) global.gc();
        }
    }
    catch { /* ignore */ }
}, 60000);

// ============ HTTPS server (panel health checks) ============
server.listen(PORT, () => {
    printLog('success', `Server listening on port ${PORT}`);
});

// ============ View-once watcher (antiviewonce + .vv saved copy) ============
// Uses handleViewOnce from AMON-BAILEYS. It listens on its own for view-once
// photos, videos and voice notes in DMs AND groups, recovers the media from
// the sender copy when keys are missing, and forwards it to the owner DM.
function isAntiviewOnceOn() {
    const raw = getSetting('antiviewonce', process.env.ANTIVIEWONCE || false);
    if (raw && typeof raw === 'object') return !!raw.enabled;
    if (typeof raw === 'string') return ['true', '1', 'on', 'yes'].includes(raw.toLowerCase());
    return !!raw;
}

function installViewOnceWatcher(sock) {
    try {
        sock.viewOnceHandler = handleViewOnce(sock, {
            onViewOnce: async (result) => {
                try {
                    // Save the media on arrival so .vv / .vv2 work even if keys are missing later.
                    cacheArrival(sock, result.key?.id || result.message?.key?.id, result.buffer, result.type, result.mimetype, result.caption);
                    if (!isAntiviewOnceOn()) return;
                    const rawBot = sock.user?.id || '';
                    if (!rawBot) return;
                    const botJid = `${rawBot.split(':')[0].split('@')[0]}@s.whatsapp.net`;
                    const chatJid = result.chatJid || '';
                    const isGroup = chatJid.endsWith('@g.us');
                    const senderRaw = String(result.sender || '').split('@')[0].split(':')[0];
                    const senderNum = (String(result.sender || '').endsWith('@lid') && lidPhoneCache.get(senderRaw))
                        ? lidPhoneCache.get(senderRaw)
                        : (senderRaw || 'Unknown');
                    const captionLine = result.caption ? `\nCaption: ${result.caption}` : '';
                    const note = `View-once saved\nFrom: @${senderNum}\nChat: ${isGroup ? 'Group' : 'DM'} (${chatJid})\nRecovered via: ${result.via || 'media'}${captionLine}`;
                    const caption = `╭━━━ ⟮ ⚡ ${config.botName} ⟯━━━━━━┈⊷\n` +
                        note.split('\n').map(l => `┃ ${l}`).join('\n') +
                        `\n╰━━━━━━━━━━━━━━━━━━┈⊷`;
                    const mentions = result.sender ? [result.sender] : [];
                    if (result.type === 'image') {
                        await sock.sendMessage(botJid, { image: result.buffer, caption, mentions });
                    }
                    else if (result.type === 'video' || result.type === 'ptv') {
                        await sock.sendMessage(botJid, { video: result.buffer, caption, mentions });
                    }
                    else if (result.type === 'audio') {
                        await sock.sendMessage(botJid, { audio: result.buffer, mimetype: result.mimetype || 'audio/ogg; codecs=opus', ptt: true });
                        await sock.sendMessage(botJid, { text: caption, mentions });
                    }
                }
                catch (e) {
                    printLog('error', `[ANTIVIEWONCE] ${e.message}`);
                }
            },
            onError: (err) => {
                if (err?.message && !/without keys/.test(err.message)) printLog('warning', `[VIEWONCE] ${err.message}`);
            }
        });
        printLog('info', 'View-once watcher installed (DM + groups)');
    }
    catch (e) {
        printLog('warning', `View-once watcher not installed: ${e.message}`);
    }
}

// ============ Start socket ============
async function startSocket() {
    if (isStarting || isShuttingDown) return;
    isStarting = true;

    try {
        if (!fs.existsSync(SESSION_PATH)) mkdirSync(SESSION_PATH, { recursive: true });
        if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }

        // Stop old client cleanly
        if (currentSock) {
            try {
                currentSock.ev.removeAllListeners();
                currentSock.ws?.close();
            }
            catch { /* ignore */ }
            currentSock = null;
        }

        // Load a session ID if one is given (SESSION / SESSION_ID env or session.json)
        try {
            const loaded = loadSessionFromSources(SESSION_PATH, config.sessionId || process.env.SESSION || process.env.SESSION_ID || '');
            if (loaded.applied) {
                printLog('success', `Session loaded from ${loaded.source}`);
            }
            else if (loaded.reason === 'invalid') {
                printLog('warning', 'SESSION ID is not valid. The bot will use terminal pairing instead.');
            }
            else if (loaded.reason === 'dead') {
                printLog('warning', 'Saved SESSION ID is dead. The bot will use terminal pairing instead.');
            }
        }
        catch (e) {
            printLog('warning', `Could not load SESSION ID: ${e.message}`);
        }

        let version;
        try {
            const res = await fetch('https://raw.githubusercontent.com/WhiskeySockets/Baileys/master/src/Defaults/baileys-version.json', { signal: AbortSignal.timeout(8000) });
            const data = await res.json();
            version = Array.isArray(data?.version) && data.version.length >= 3 ? data.version : undefined;
        }
        catch { /* ignore */ }
        if (!version) {
            try { version = (await fetchLatestBaileysVersion()).version; } catch { /* ignore */ }
        }

        const { state, saveCreds } = await useMultiFileAuthState(SESSION_PATH);

        const sock = makeWASocket({
            ...(version ? { version } : {}),
            logger: pino({ level: 'silent' }),
            browser: Browsers.ubuntu('Chrome'),
            auth: {
                creds: state.creds,
                keys: state.keys
            },
            markOnlineOnConnect: true,
            generateHighQualityLinkPreview: true,
            syncFullHistory: false,
            emitOwnEvents: true,
            fireInitQueries: true,
            defaultQueryTimeoutMs: 60000,
            connectTimeoutMs: 60000,
            keepAliveIntervalMs: 25000,
            msgRetryCounterCache: new NodeCache(),
            getMessage: async (key) => {
                try {
                    const jid = jidNormalizedUser(key.remoteJid);
                    const msg = await store.loadMessage(jid, key.id);
                    return msg?.message || '';
                }
                catch { return ''; }
            },
            patchMessageBeforeSending: (message) => {
                const requiresPatch = !!(message.buttonsMessage || message.templateMessage || message.listMessage);
                if (requiresPatch) {
                    message = {
                        viewOnceMessage: {
                            message: {
                                messageContextInfo: { deviceListMetadataVersion: 2, deviceListMetadata: {} },
                                ...message,
                            },
                        },
                    };
                }
                return message;
            },
        });

        currentSock = sock;
        globalThis.currentSock = sock;
        sock.store = store;
        if (sock.user?.id) setLinkedJid(sock.user.id);
        sock.public = true;

        // ---------- Stealth mode wrappers ----------
        const _sendPresence = sock.sendPresenceUpdate?.bind(sock);
        if (_sendPresence) {
            sock.sendPresenceUpdate = async (...args) => {
                const ghost = await store.getSetting('global', 'stealthMode');
                if (ghost?.enabled) return;
                return _sendPresence(...args);
            };
        }
        const _readMessages = sock.readMessages?.bind(sock);
        if (_readMessages) {
            sock.readMessages = async (...args) => {
                const ghost = await store.getSetting('global', 'stealthMode');
                if (ghost?.enabled) return;
                return _readMessages(...args);
            };
        }
        const _sendReceipt = sock.sendReceipt?.bind(sock);
        if (_sendReceipt) {
            sock.sendReceipt = async (...args) => {
                const ghost = await store.getSetting('global', 'stealthMode');
                if (ghost?.enabled) return;
                return _sendReceipt(...args);
            };
        }
        const _query = sock.query?.bind(sock);
        if (_query) {
            sock.query = async (node, ...args) => {
                const ghost = await store.getSetting('global', 'stealthMode');
                if (ghost?.enabled) {
                    if (node?.tag === 'receipt') return;
                    if (node?.attrs?.type === 'read' || node?.attrs?.type === 'read-self') return;
                }
                return _query(node, ...args);
            };
        }

        // ---------- Helpers ----------
        sock.decodeJid = (jid) => {
            if (!jid) return jid;
            if (/:\d+@/gi.test(jid)) {
                const decode = jidDecode(jid) || {};
                return (decode.user && decode.server && `${decode.user}@${decode.server}`) || jid;
            }
            return jid;
        };

        sock.getName = (jid, withoutContact = false) => {
            const id = sock.decodeJid(jid);
            withoutContact = sock.withoutContact || withoutContact;
            let v;
            if (id.endsWith('@g.us')) {
                return new Promise(async (resolve) => {
                    v = store.contacts?.[id] || {};
                    if (!(v.name || v.subject)) {
                        try { v = (await sock.groupMetadata(id)) || {}; } catch { v = {}; }
                    }
                    resolve(v.name || v.subject || id);
                });
            }
            v = id === '0@s.whatsapp.net'
                ? { id, name: 'WhatsApp' }
                : id === sock.decodeJid(sock.user?.id) ? sock.user : (store.contacts?.[id] || {});
            return (withoutContact ? '' : v.name) || v.subject || v.verifiedName || id.split('@')[0];
        };

        sock.serializeM = (m) => smsg(sock, m, store);

        sock.isGhostMode = async () => {
            const ghost = await store.getSetting('global', 'stealthMode');
            return !!ghost?.enabled;
        };

        // ---------- Events ----------
        sock.ev.on('creds.update', saveCreds);
        store.bind(sock.ev);
        installViewOnceWatcher(sock);

        if (sock.signalRepository?.lidMapping?.on) {
            try {
                sock.signalRepository.lidMapping.on('update', (updates) => {
                    for (const update of updates || []) {
                        if (update.lid && update.pn) {
                            cacheLidPhone(update.lid.split('@')[0].split(':')[0], String(update.pn).split('@')[0].split(':')[0].replace(/\D/g, ''));
                        }
                    }
                });
            }
            catch { /* ignore */ }
        }
        sock.ev.on('lid-mapping.update', (map) => {
            try {
                for (const [lid, pn] of Object.entries(map || {})) {
                    cacheLidPhone(String(lid).split('@')[0].split(':')[0], String(pn).split('@')[0].split(':')[0].replace(/\D/g, ''));
                }
            }
            catch { /* ignore */ }
        });

        sock.ev.on('messages.upsert', async (chatUpdate) => {
            try {
                const mek = chatUpdate.messages?.[0];
                if (!mek?.message) return;
                mek.message = (Object.keys(mek.message)[0] === 'ephemeralMessage')
                    ? mek.message.ephemeralMessage.message
                    : mek.message;
                if (!mek.message) return;
                if (mek.key?.remoteJid === 'status@broadcast') {
                    await handleStatus(sock, chatUpdate);
                    return;
                }
                if (mek.key.id?.startsWith('BAE5') && mek.key.id.length === 16) return;

                // LID mapping: resolve @lid sender to the real phone JID
                try {
                    const rawSender = mek.key?.participant || mek.key?.remoteJid;
                    if (rawSender?.endsWith('@lid')) {
                        const resolved = await resolveSenderJid(rawSender, mek.key.remoteJid, sock, mek.key);
                        if (resolved && !String(resolved).endsWith('@lid')) {
                            cachePair(rawSender.split('@')[0].split(':')[0], String(resolved).split('@')[0].split(':')[0]);
                            if (mek.key.participant) mek.key.participant = resolved;
                        }
                    }
                }
                catch { /* ignore */ }

                try {
                    await handleMessages(sock, chatUpdate);
                }
                catch (err) {
                    printLog('error', `Error in handleMessages: ${err.message}`);
                    if (mek.key?.remoteJid) {
                        await sock.sendMessage(mek.key.remoteJid, {
                            text: '❌ An error occurred while processing your message.'
                        }).catch(() => { });
                    }
                }
            }
            catch (err) {
                printLog('error', `Error in messages.upsert: ${err.message}`);
            }
        });

        sock.ev.on('contacts.update', (update) => {
            for (const contact of update || []) {
                const id = sock.decodeJid(contact.id);
                if (store?.contacts) store.contacts[id] = { id, name: contact.notify };
            }
        });

        sock.ev.on('call', async (calls) => {
            await handleCall(sock, calls);
        });

        sock.ev.on('group-participants.update', async (update) => {
            await handleGroupParticipantUpdate(sock, update);
        });

        sock.ev.on('status.update', async (status) => {
            await handleStatus(sock, status);
        });

        sock.ev.on('messages.reaction', async (reaction) => {
            await handleStatus(sock, reaction);
        });

        // ---------- Terminal pairing ----------
        if (!state.creds?.registered) {
            if (useMobile) {
                printLog('error', 'Cannot use pairing code with --mobile');
            }
            else if (pairingCode) {
                try {
                    await requestPairingWithPrompt(sock, { number: config.pairingNumber || process.env.PAIRING_NUMBER || '' });
                }
                catch (err) {
                    printLog('error', `Pairing failed: ${err.message}`);
                    printLog('info', 'Set PAIRING_NUMBER in your env vars, or run in a terminal and type your number.');
                }
            }
        }

        // ---------- Connection updates ----------
        sock.ev.on('connection.update', async (update) => {
            const { connection, lastDisconnect } = update;

            if (connection === 'open') {
                reconnectAttempts = 0;
                printLog('success', `⚡ ${config.botName} connected as ${sock.user?.id}`);
                setLinkedJid(sock.user?.id);

                // Auto-join the official channel newsletter
                try {
                    const chJid = config.channelJid;
                    if (chJid && typeof sock.newsletterFollow === 'function') {
                        await sock.newsletterFollow(chJid);
                        printLog('success', `📥 Joined channel: ${config.channelName} (${config.channelLink})`);
                    }
                }
                catch (e) {
                    printLog('warning', `Channel auto-join failed: ${e.message}`);
                }

                // LID cache the bot itself
                try {
                    const meNum = String(sock.user?.id || '').split(':')[0].split('@')[0].replace(/\D/g, '');
                    const meLid = sock.user?.lid ? String(sock.user.lid).split(':')[0].split('@')[0] : '';
                    if (meNum && meLid) cacheLidPhone(meLid, meNum);
                }
                catch { /* ignore */ }

                // Auto bio
                try {
                    const setbioModule = await import('./plugins/Owner/setbio.js');
                    const startAutoBio = setbioModule.startAutoBio || setbioModule.default?.startAutoBio;
                    if (typeof startAutoBio === 'function') startAutoBio(sock);
                }
                catch (e) {
                    printLog('warning', `Auto bio not started: ${e.message}`);
                }

                // First start message
                if (!startMessageSent) {
                    startMessageSent = true;
                    try {
                        let botNumber = `${sock.user.id.split(':')[0]}@s.whatsapp.net`;
                        const startText = `╭━━━ ⟮ ⚡ ${config.botName} ⟯━━━━━━┈⊷\n` +
                            `┃ ✅ Bot Connected Successfully!\n` +
                            `┃ ⏰ Time: ${new Date().toLocaleString()}\n` +
                            `┃ 📱 Status: Online and Ready!\n` +
                            `┃ 🔖 Version: ${config.version}\n` +
                            `┃ 📚 Library: ${config.library}\n` +
                            `╰━━━━━━━━━━━━━━━━━━┈⊷`;
                        await sock.sendMessage(botNumber, {
                            text: startText,
                            contextInfo: {
                                forwardingScore: 1,
                                isForwarded: true,
                                forwardedNewsletterMessageInfo: {
                                    newsletterJid: '120363412640750582@newsletter',
                                    newsletterName: 'REAPER-XMD',
                                    serverMessageId: -1
                                }
                            }
                        });
                    }
                    catch (error) {
                        printLog('warning', `Start message not sent: ${error.message}`);
                    }
                }

                printLog('info', `Plugins   : ${commandHandler.commands.size}`);
                printLog('info', `Prefixes  : ${config.prefixes.length ? config.prefixes.join(', ') : 'none'}`);
                printLog('info', `Backend   : ${store.getStats().backend}`);
            }

            if (connection === 'close') {
                const statusCode = lastDisconnect?.error?.output?.statusCode;
                const errorMessage = lastDisconnect?.error?.message || '';
                printLog('warning', `Connection closed. Status: ${statusCode}, Error: ${errorMessage}`);

                const loggedOut = statusCode === DisconnectReason.loggedOut || statusCode === 401;
                const replaced = statusCode === DisconnectReason.connectionReplaced || statusCode === 409;
                const forbidden = statusCode === 403 || statusCode === 428;

                if (loggedOut || replaced || forbidden || /logged|replaced|terminated|unlinked|invalid/i.test(errorMessage)) {
                    // Session is dead: clear it and go back to terminal pairing. Do not crash-loop.
                    printLog('warning', 'Session invalid or logged out. Clearing session and waiting for new pairing...');
                    try { markCurrentSessionDead(); } catch { /* ignore */ }
                    try { rmSync(SESSION_PATH, { recursive: true, force: true }); } catch { /* ignore */ }
                    printLog('info', 'Restarting in 5s. Pair again from the terminal (npm start), or set PAIRING_NUMBER.');
                    reconnectTimer = setTimeout(() => {
                        reconnectTimer = null;
                        isStarting = false;
                        startSocket();
                    }, 5000);
                    return;
                }

                reconnectAttempts++;
                const wait = Math.min(3000 * Math.pow(1.5, reconnectAttempts - 1), 60000);
                printLog('info', `Reconnecting in ${Math.round(wait / 1000)}s... (attempt ${reconnectAttempts})`);
                reconnectTimer = setTimeout(() => {
                    reconnectTimer = null;
                    isStarting = false;
                    startSocket();
                }, wait);
            }
        });

        isStarting = false;
    }
    catch (error) {
        isStarting = false;
        printLog('error', `Error in startSocket: ${error.message}`);
        console.error(error.stack);
        reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            startSocket();
        }, 10000);
    }
}

async function main() {
    try { await compileAll(); } catch (e) { printLog('warning', `compileAll: ${e.message}`); }
    await commandHandler.loadCommands();
    printLog('info', `⚡ Starting ${config.botName} v${config.version} (${config.library})...`);
    printLog('info', 'Not linked? Type your number at the prompt. Terminal pairing is the best way.');
    await startSocket();
}

main();

// ============ Global error handlers: log, do not exit-loop ============
process.on('uncaughtException', (err) => {
    printLog('error', `Uncaught Exception: ${err.message}`);
    console.error(err.stack);
    try {
        writeErrorLog({ type: 'uncaughtException', error: err.message, stack: err.stack, timestamp: new Date().toISOString() });
    }
    catch { /* ignore */ }
});

process.on('unhandledRejection', (err) => {
    printLog('error', `Unhandled Rejection: ${err?.message || err}`);
    try {
        writeErrorLog({ type: 'unhandledRejection', error: String(err?.message || err), stack: err?.stack, timestamp: new Date().toISOString() });
    }
    catch { /* ignore */ }
});

process.on('SIGINT', () => {
    isShuttingDown = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    process.exit(0);
});

server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
        printLog('error', `Address localhost:${PORT} in use`);
        try { server.close(); } catch { /* ignore */ }
    }
    else {
        printLog('error', `Server error: ${error.message}`);
    }
});

console.log(chalk.green(`⚡ ${config.botName} Bot started successfully!`));
