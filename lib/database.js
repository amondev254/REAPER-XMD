import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class Database {
    constructor() {
        this.dataDir = path.join(__dirname, '..', 'data');
        this.ensureDataDir();

        this.data = {
            groups: this.load('groups') || {},
            users: this.load('users') || {},
            warnings: this.load('warnings') || {},
            banned: this.load('banned') || {},
            lastSeen: this.load('lastSeen') || {},
            ownerInfo: this.load('ownerInfo') || {},
            settings: this.load('settings') || {}
        };
        this._lastSeenSaveAt = 0;
    }

    // ── Owner Info Overrides ──────────────────────────────────────────────
    getOwnerInfo() {
        return this.data.ownerInfo || {};
    }

    setOwnerInfo(key, value) {
        if (!this.data.ownerInfo) this.data.ownerInfo = {};
        this.data.ownerInfo[key] = value;
        this.save('ownerInfo');
    }

    // ── Auto-Approve join requests ──────────────────────────────────────
    getAutoAdd() {
        const DEFAULTS = { enabled: true, delaySeconds: 60, countryCode: 'all' };
        if (!this.data.settings.autoAdd) {
            this.data.settings.autoAdd = { ...DEFAULTS };
            this.save('settings');
        } else {
            let changed = false;
            for (const [k, v] of Object.entries(DEFAULTS)) {
                if (!(k in this.data.settings.autoAdd)) {
                    this.data.settings.autoAdd[k] = v;
                    changed = true;
                }
            }
            if (changed) this.save('settings');
        }
        return this.data.settings.autoAdd;
    }

    setAutoAdd(key, value) {
        const current = this.getAutoAdd();
        current[key] = value;
        this.data.settings.autoAdd = current;
        this.save('settings');
    }

    // ── Activity tracking ──────────────────────────────────────────────
    markSeen(groupId, userJid) {
        if (!groupId || !userJid) return;
        if (!this.data.lastSeen[groupId]) this.data.lastSeen[groupId] = {};
        this.data.lastSeen[groupId][userJid] = Date.now();
        const now = Date.now();
        if (now - this._lastSeenSaveAt > 30000) {
            this._lastSeenSaveAt = now;
            try { this.save('lastSeen'); } catch (_) {}
        }
    }

    getLastSeen(groupId, userJid) {
        return this.data.lastSeen?.[groupId]?.[userJid] || 0;
    }

    // ── Message Count Tracking ──────────────────────────────────────────
    incrementMessageCount(groupId, userJid) {
        if (!groupId || !userJid) return;
        if (!this.data.lastSeen[groupId]) this.data.lastSeen[groupId] = {};
        
        if (!this.data.lastSeen[groupId][userJid]) {
            this.data.lastSeen[groupId][userJid] = { lastSeen: Date.now(), msgCount: 0 };
        } else if (typeof this.data.lastSeen[groupId][userJid] === 'number') {
            const oldTime = this.data.lastSeen[groupId][userJid];
            this.data.lastSeen[groupId][userJid] = { lastSeen: oldTime, msgCount: 0 };
        }
        
        this.data.lastSeen[groupId][userJid].lastSeen = Date.now();
        this.data.lastSeen[groupId][userJid].msgCount = (this.data.lastSeen[groupId][userJid].msgCount || 0) + 1;
        
        const now = Date.now();
        if (now - this._lastSeenSaveAt > 30000) {
            this._lastSeenSaveAt = now;
            try { this.save('lastSeen'); } catch (_) {}
        }
    }

    getMessageCount(groupId, userJid) {
        const data = this.data.lastSeen?.[groupId]?.[userJid];
        if (!data) return 0;
        if (typeof data === 'number') return 0;
        return data.msgCount || 0;
    }

    getAllUserActivity(groupId) {
        if (!this.data.lastSeen || !this.data.lastSeen[groupId]) return {};
        return this.data.lastSeen[groupId];
    }

    ensureDataDir() {
        if (!fs.existsSync(this.dataDir)) {
            fs.mkdirSync(this.dataDir, { recursive: true });
        }
    }

    load(filename) {
        const filePath = path.join(this.dataDir, `${filename}.json`);
        if (fs.existsSync(filePath)) {
            try { return JSON.parse(fs.readFileSync(filePath, 'utf8')); } catch (e) { return null; }
        }
        return null;
    }

    save(filename) {
        const filePath = path.join(this.dataDir, `${filename}.json`);
        fs.writeFileSync(filePath, JSON.stringify(this.data[filename], null, 2));
    }

    // ── Group methods ──────────────────────────────────────────────────
    getGroup(groupId) {
        const DEFAULTS = {
            antilink: false,
            antilinkAction: 'delete',
            antimention: false,
            antimentionMode: 'normal',
            antimentionAction: 'warn',
            antimentionMax: 5,
            antimentionWarnings: {},
            welcome: false,
            welcomeMessage: '',
            goodbye: false,
            goodbyeMessage: '',
            introcard: false,
            introcardMessage: '',
            introcardTitle: '',
            introcardTheme: 'default',
            introcardVideo: null,
            mute: false,
            pasquaai: false,
            antiedit: false,
            antidelete: false,
            antihijack: false,
            antibot: false,
            antibotMode: 'kick',
            antisticker: false,
            antiviewonce: false,
        };

        if (!this.data.groups[groupId]) {
            this.data.groups[groupId] = { ...DEFAULTS };
            this.save('groups');
        } else {
            let changed = false;
            for (const [k, v] of Object.entries(DEFAULTS)) {
                if (!(k in this.data.groups[groupId])) {
                    this.data.groups[groupId][k] = v;
                    changed = true;
                }
            }
            if (changed) this.save('groups');
        }

        return this.data.groups[groupId];
    }

    setGroup(groupId, key, value) {
        if (!this.data.groups[groupId]) this.data.groups[groupId] = {};
        this.data.groups[groupId][key] = value;
        this.save('groups');
    }

    getGroupData(groupId, key) {
        return this.getGroup(groupId)[key];
    }

    setGroupData(groupId, key, value) {
        this.setGroup(groupId, key, value);
    }

    // ── Session mode ──────────────────────────────────────────────────
    getSelfMode(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return !!this.data.users[phoneNumber].selfMode;
    }

    setSelfMode(phoneNumber, value) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        this.data.users[phoneNumber].selfMode = value;
        this.save('users');
    }

    // ── Menu design ──────────────────────────────────────────────────
    getMenuDesign(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return this.data.users[phoneNumber].menuDesign || 'nor';
    }

    setMenuDesign(phoneNumber, value) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        this.data.users[phoneNumber].menuDesign = String(value || 'nor').toLowerCase();
        this.save('users');
    }

    // ── Auto-Typing toggle ──────────────────────────────────────────
    getAutoTyping(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return !!this.data.users[phoneNumber].autoTyping;
    }

    setAutoTyping(phoneNumber, value) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        this.data.users[phoneNumber].autoTyping = !!value;
        this.save('users');
    }

    // ── Auto-Recording toggle ───────────────────────────────────────
    getAutoRecording(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return !!this.data.users[phoneNumber].autoRecording;
    }

    setAutoRecording(phoneNumber, value) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        this.data.users[phoneNumber].autoRecording = !!value;
        this.save('users');
    }

    getOwnerNumber(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return this.data.users[phoneNumber].ownerNumber || phoneNumber;
    }

    // ── Prefix ──────────────────────────────────────────────────────
    getPrefix(phoneNumber) {
        if (!this.data.users[phoneNumber]) return undefined;
        const val = this.data.users[phoneNumber].prefix;
        if (val === null || val === 'null') return null;
        if (typeof val === 'string') return val;
        return undefined;
    }

    setPrefix(phoneNumber, value) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        this.data.users[phoneNumber].prefix = value;
        this.save('users');
    }

    // ── Ban ──────────────────────────────────────────────────────────
    isBanned(userId) {
        return !!this.data.banned[userId];
    }

    setBanned(userId, value) {
        this.data.banned[userId] = value;
        this.save('banned');
    }

    // ── Warnings ────────────────────────────────────────────────────
    addWarning(groupId, userId) {
        if (!this.data.warnings[groupId]) this.data.warnings[groupId] = {};
        if (!this.data.warnings[groupId][userId]) this.data.warnings[groupId][userId] = 0;
        this.data.warnings[groupId][userId]++;
        this.save('warnings');
        return this.data.warnings[groupId][userId];
    }

    getWarnings(groupId, userId) {
        return this.data.warnings[groupId]?.[userId] || 0;
    }

    resetWarnings(groupId, userId) {
        if (this.data.warnings[groupId]) {
            delete this.data.warnings[groupId][userId];
            this.save('warnings');
        }
    }

    // ── Chatbot DM ──────────────────────────────────────────────────
    getChatbotDM(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return !!this.data.users[phoneNumber].chatbotDM;
    }

    setChatbotDM(phoneNumber, value) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        this.data.users[phoneNumber].chatbotDM = value;
        this.save('users');
    }

    // ── Chatbot DM Voice ───────────────────────────────────────────
    getChatbotDMVoice(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return !!this.data.users[phoneNumber].chatbotDMVoice;
    }

    setChatbotDMVoice(phoneNumber, value) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        this.data.users[phoneNumber].chatbotDMVoice = value;
        this.save('users');
    }

    // ── Group Chatbot ──────────────────────────────────────────────
    _ensureGroup(groupId) {
        if (!this.data.groups) this.data.groups = {};
        if (!this.data.groups[groupId]) this.data.groups[groupId] = {};
        return this.data.groups[groupId];
    }

    getChatbot(groupId) { return !!this._ensureGroup(groupId).chatbot; }
    setChatbot(groupId, value) { this._ensureGroup(groupId).chatbot = !!value; this.save('groups'); }
    getChatbotVoice(groupId) { return !!this._ensureGroup(groupId).chatbotVoice; }
    setChatbotVoice(groupId, value) { this._ensureGroup(groupId).chatbotVoice = !!value; this.save('groups'); }
    getChatbotPersona(groupId) { return this._ensureGroup(groupId).chatbotPersona || null; }
    setChatbotPersona(groupId, val) {
        const g = this._ensureGroup(groupId);
        if (val) g.chatbotPersona = String(val).slice(0, 1000);
        else delete g.chatbotPersona;
        this.save('groups');
    }

    // ── Neuro System ────────────────────────────────────────────────
    getNeuro(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return !!this.data.users[phoneNumber].neuro;
    }

    setNeuro(phoneNumber, value) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        this.data.users[phoneNumber].neuro = !!value;
        this.save('users');
    }

    // ── Sudo Users ──────────────────────────────────────────────────
    getSudoUsers(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return this.data.users[phoneNumber].sudoUsers || [];
    }

    addSudoUser(phoneNumber, userJid) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        if (!this.data.users[phoneNumber].sudoUsers) this.data.users[phoneNumber].sudoUsers = [];
        const list = this.data.users[phoneNumber].sudoUsers;
        if (!list.includes(userJid)) {
            list.push(userJid);
            this.save('users');
        }
    }

    removeSudoUser(phoneNumber, userJid) {
        if (!this.data.users[phoneNumber]) return;
        if (!this.data.users[phoneNumber].sudoUsers) return;
        this.data.users[phoneNumber].sudoUsers =
            this.data.users[phoneNumber].sudoUsers.filter(j => j !== userJid);
        this.save('users');
    }

    isSudoUser(phoneNumber, userJid) {
        const list = this.getSudoUsers(phoneNumber);
        const base = userJid.split(':')[0] + '@s.whatsapp.net';
        return list.some(j => j === userJid || j === base);
    }

    // ── Mod Users ──────────────────────────────────────────────────
    getModUsers(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return this.data.users[phoneNumber].modUsers || [];
    }

    addModUser(phoneNumber, userJid) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        if (!this.data.users[phoneNumber].modUsers) this.data.users[phoneNumber].modUsers = [];
        const list = this.data.users[phoneNumber].modUsers;
        if (!list.includes(userJid)) { list.push(userJid); this.save('users'); }
    }

    removeModUser(phoneNumber, userJid) {
        if (!this.data.users[phoneNumber]?.modUsers) return;
        this.data.users[phoneNumber].modUsers =
            this.data.users[phoneNumber].modUsers.filter(j => j !== userJid);
        this.save('users');
    }

    isModUser(phoneNumber, userJid) {
        const list = this.getModUsers(phoneNumber);
        const base = (userJid || '').split(':')[0] + (userJid?.includes('@') ? '' : '@s.whatsapp.net');
        const normBase = userJid?.split(':')[0];
        return list.some(j => j === userJid || j === base || j.split(':')[0] === normBase);
    }

    // ── Auto-view status ───────────────────────────────────────────
    getAutoViewStatus(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return !!this.data.users[phoneNumber].autoViewStatus;
    }

    setAutoViewStatus(phoneNumber, value) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        this.data.users[phoneNumber].autoViewStatus = !!value;
        this.save('users');
    }

    // ── Auto-save status ───────────────────────────────────────────
    getAutoSaveStatus(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return !!this.data.users[phoneNumber].autoSaveStatus;
    }

    setAutoSaveStatus(phoneNumber, value) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        this.data.users[phoneNumber].autoSaveStatus = !!value;
        this.save('users');
    }

    // ── Auto-Read ──────────────────────────────────────────────────
    getAutoRead(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return !!this.data.users[phoneNumber].autoRead;
    }

    setAutoRead(phoneNumber, value) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        this.data.users[phoneNumber].autoRead = !!value;
        this.save('users');
    }

    // ── Ghost Mode ─────────────────────────────────────────────────
    getGhostMode(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return !!this.data.users[phoneNumber].ghostMode;
    }

    setGhostMode(phoneNumber, value) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        this.data.users[phoneNumber].ghostMode = !!value;
        this.save('users');
    }

    // ── Anti-Mention Warnings ──────────────────────────────────────
    addAntiMentionWarning(groupId, userId) {
        const group = this.getGroup(groupId);
        if (!group.antimentionWarnings) group.antimentionWarnings = {};
        if (!group.antimentionWarnings[userId]) group.antimentionWarnings[userId] = 0;
        group.antimentionWarnings[userId]++;
        this.setGroup(groupId, 'antimentionWarnings', group.antimentionWarnings);
        return group.antimentionWarnings[userId];
    }

    getAntiMentionWarnings(groupId, userId) {
        const group = this.getGroup(groupId);
        return group.antimentionWarnings?.[userId] || 0;
    }

    resetAntiMentionWarnings(groupId, userId) {
        const group = this.getGroup(groupId);
        if (group.antimentionWarnings) {
            delete group.antimentionWarnings[userId];
            this.setGroup(groupId, 'antimentionWarnings', group.antimentionWarnings);
        }
    }

    // ── Language System ──────────────────────────────────────────────
    getLanguage(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return this.data.users[phoneNumber].language || 'english';
    }

    setLanguage(phoneNumber, lang) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        this.data.users[phoneNumber].language = lang.toLowerCase().trim();
        this.save('users');
    }

    // ── Font System ──────────────────────────────────────────────────
    getFont(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return this.data.users[phoneNumber].font || 1;
    }

    setFont(phoneNumber, fontNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        this.data.users[phoneNumber].font = fontNumber;
        this.save('users');
    }

    // ── Aza / Bank Details ─────────────────────────────────────────
    getAzaDetails(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return this.data.users[phoneNumber].azaDetails || null;
    }

    setAzaDetails(phoneNumber, details) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        if (details === null) {
            delete this.data.users[phoneNumber].azaDetails;
        } else {
            this.data.users[phoneNumber].azaDetails = details;
        }
        this.save('users');
    }

    // ── Muted Users ─────────────────────────────────────────────────
    setMutedUser(groupId, userId, expiresAt) {
        const group = this.getGroup(groupId);
        if (!group.mutedUsers) group.mutedUsers = {};
        group.mutedUsers[userId] = expiresAt;
        this.setGroup(groupId, 'mutedUsers', group.mutedUsers);
    }

    removeMutedUser(groupId, userId) {
        const group = this.getGroup(groupId);
        if (group.mutedUsers) {
            delete group.mutedUsers[userId];
            this.setGroup(groupId, 'mutedUsers', group.mutedUsers);
        }
    }

    isUserMuted(groupId, userId) {
        const group = this.getGroup(groupId);
        if (!group.mutedUsers || !group.mutedUsers[userId]) return false;
        
        const expiresAt = group.mutedUsers[userId];
        if (Date.now() > expiresAt) {
            delete group.mutedUsers[userId];
            this.setGroup(groupId, 'mutedUsers', group.mutedUsers);
            return false;
        }
        return true;
    }

    getMutedUsers(groupId) {
        const group = this.getGroup(groupId);
        if (!group.mutedUsers) return {};
        
        const now = Date.now();
        const activeMutes = {};
        for (const [userId, expiresAt] of Object.entries(group.mutedUsers)) {
            if (now <= expiresAt) {
                activeMutes[userId] = expiresAt;
            }
        }
        
        if (Object.keys(activeMutes).length !== Object.keys(group.mutedUsers).length) {
            this.setGroup(groupId, 'mutedUsers', activeMutes);
        }
        
        return activeMutes;
    }

    // ── Blocked Stickers ──────────────────────────────────────────────
    blockSticker(groupId, stickerHash) {
        const group = this.getGroup(groupId);
        if (!group.blockedStickers) group.blockedStickers = [];
        if (!group.blockedStickers.includes(stickerHash)) {
            group.blockedStickers.push(stickerHash);
            this.setGroup(groupId, 'blockedStickers', group.blockedStickers);
        }
    }

    unblockSticker(groupId, stickerHash) {
        const group = this.getGroup(groupId);
        if (group.blockedStickers) {
            group.blockedStickers = group.blockedStickers.filter(h => h !== stickerHash);
            this.setGroup(groupId, 'blockedStickers', group.blockedStickers);
        }
    }

    isStickerBlocked(groupId, stickerHash) {
        const group = this.getGroup(groupId);
        return group.blockedStickers?.includes(stickerHash) || false;
    }

    getBlockedStickers(groupId) {
        const group = this.getGroup(groupId);
        return group.blockedStickers || [];
    }

    // ── Anti-Link Warnings ──────────────────────────────────────────
    addAntiLinkWarning(groupId, userId) {
        const group = this.getGroup(groupId);
        if (!group.antilinkWarnings) group.antilinkWarnings = {};
        if (!group.antilinkWarnings[userId]) {
            group.antilinkWarnings[userId] = { count: 0, lastWarning: 0 };
        }
        
        const now = Date.now();
        const cooldown = (group.antilinkCooldown || 24) * 60 * 60 * 1000;
        
        if (now - group.antilinkWarnings[userId].lastWarning > cooldown) {
            group.antilinkWarnings[userId].count = 0;
        }
        
        group.antilinkWarnings[userId].count++;
        group.antilinkWarnings[userId].lastWarning = now;
        
        this.setGroup(groupId, 'antilinkWarnings', group.antilinkWarnings);
        return group.antilinkWarnings[userId].count;
    }

    getAntiLinkWarnings(groupId, userId) {
        const group = this.getGroup(groupId);
        if (!group.antilinkWarnings || !group.antilinkWarnings[userId]) return 0;
        
        const now = Date.now();
        const cooldown = (group.antilinkCooldown || 24) * 60 * 60 * 1000;
        
        if (now - group.antilinkWarnings[userId].lastWarning > cooldown) {
            return 0;
        }
        
        return group.antilinkWarnings[userId].count;
    }

    resetAntiLinkWarnings(groupId, userId) {
        const group = this.getGroup(groupId);
        if (group.antilinkWarnings && group.antilinkWarnings[userId]) {
            delete group.antilinkWarnings[userId];
            this.setGroup(groupId, 'antilinkWarnings', group.antilinkWarnings);
        }
    }

    // ── Sticker Custom Commands ──────────────────────────────────────
    setStickerCmd(groupId, stickerHash, responseText) {
        const group = this.getGroup(groupId);
        if (!group.stickerCmds) group.stickerCmds = {};
        group.stickerCmds[stickerHash] = responseText;
        this.setGroup(groupId, 'stickerCmds', group.stickerCmds);
    }

    deleteStickerCmd(groupId, stickerHash) {
        const group = this.getGroup(groupId);
        if (group.stickerCmds && group.stickerCmds[stickerHash]) {
            delete group.stickerCmds[stickerHash];
            this.setGroup(groupId, 'stickerCmds', group.stickerCmds);
            return true;
        }
        return false;
    }

    getStickerCmd(groupId, stickerHash) {
        const group = this.getGroup(groupId);
        return group.stickerCmds?.[stickerHash] || null;
    }

    getAllStickerCmds(groupId) {
        const group = this.getGroup(groupId);
        return group.stickerCmds || {};
    }

    // ── Mention React ──────────────────────────────────────────────────
    getMentionReact(phoneNumber, userPhone) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        const key = `mentionReact_${userPhone || phoneNumber}`;
        return this.data.users[phoneNumber][key] || { enabled: false, emoji: '👀' };
    }

    setMentionReact(phoneNumber, value, userPhone) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        const key = `mentionReact_${userPhone || phoneNumber}`;
        this.data.users[phoneNumber][key] = value;
        this.save('users');
    }

    getAllMentionReacts(phoneNumber) {
        if (!this.data.users[phoneNumber]) return [];
        const results = [];
        for (const [k, v] of Object.entries(this.data.users[phoneNumber])) {
            if (k.startsWith('mentionReact_') && v?.enabled && v?.emoji) {
                const userPhone = k.replace('mentionReact_', '');
                results.push({ userPhone, emoji: v.emoji });
            }
        }
        return results;
    }

    // ── Do Not Disturb (DND) ─────────────────────────────────────────
    getDndMode(phoneNumber) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        return this.data.users[phoneNumber].dndMode || { enabled: false, message: '' };
    }

    setDndMode(phoneNumber, value) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        this.data.users[phoneNumber].dndMode = value;
        this.save('users');
    }

    // ── Mention Message ──────────────────────────────────────────────
    getMentionMessage(phoneNumber, userPhone) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        const key = `mentionMsg_${userPhone || phoneNumber}`;
        return this.data.users[phoneNumber][key] || { enabled: false, message: '' };
    }

    setMentionMessage(phoneNumber, value, userPhone) {
        if (!this.data.users[phoneNumber]) this.data.users[phoneNumber] = {};
        const key = `mentionMsg_${userPhone || phoneNumber}`;
        this.data.users[phoneNumber][key] = value;
        this.save('users');
    }

    getAllMentionMessages(phoneNumber) {
        if (!this.data.users[phoneNumber]) return [];
        const results = [];
        for (const [k, v] of Object.entries(this.data.users[phoneNumber])) {
            if (k.startsWith('mentionMsg_') && v?.enabled && v?.message) {
                const userPhone = k.replace('mentionMsg_', '');
                results.push({ userPhone, message: v.message });
            }
        }
        return results;
    }
}

export default new Database();