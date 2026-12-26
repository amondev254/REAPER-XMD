// config.js - Internal Bot Configuration
// Settings saved with commands (.setprefix, .setbotname, .mode ...) are stored in
// data/settings.json and loaded here on every start, so they stay the way you set them.

import { settings } from './settings.js';
import { getSetting, setSetting, parsePrefixes } from './lib/settingsStore.js';

// Check if settings exist
if (!settings) {
    console.error('❌ settings.js not found!');
    console.log('💡 Create settings.js with your configuration');
    process.exit(1);
}

const VERSION = '3.4.0';

// Saved settings override env defaults
const savedPrefixes = parsePrefixes(getSetting('prefixes', null));
const _prefixSource = (savedPrefixes && savedPrefixes.length) ? savedPrefixes : parsePrefixes(settings.prefixes) || ['.'];
const _prefixes = _prefixSource;

// Determine which database to use (with priority)
let dbType = 'JSON';
let dbUrl = '';

// Check for PostgreSQL (Supabase)
if (settings.postgresUrl && settings.postgresUrl.trim() && settings.postgresUrl !== '') {
    dbType = 'PostgreSQL';
    dbUrl = settings.postgresUrl.trim();
    console.log('✅ Using PostgreSQL (Supabase)');
}
// Check for MongoDB
else if (settings.mongoUrl && settings.mongoUrl.trim() && settings.mongoUrl !== '') {
    dbType = 'MongoDB';
    dbUrl = settings.mongoUrl.trim();
    console.log('✅ Using MongoDB');
}
// Check for MySQL
else if (settings.mysqlUrl && settings.mysqlUrl.trim() && settings.mysqlUrl !== '') {
    dbType = 'MySQL';
    dbUrl = settings.mysqlUrl.trim();
    console.log('✅ Using MySQL');
}
// Check for SQLite
else if (settings.dbUrl && settings.dbUrl.trim() && settings.dbUrl !== '') {
    dbType = 'SQLite';
    dbUrl = settings.dbUrl.trim();
    console.log('✅ Using SQLite');
}
else {
    console.log('ℹ️ No database configured, using JSON storage');
}

// ========== FIX: Get port from settings with fallback ==========
const PORT = Number(settings.port) || 3000; // Default to 3000 if not set

const config = {
    // ========================================
    // 📦 BOT VERSION & INTERNALS
    // ========================================

    version: VERSION,
    library: 'AMON-BAILEYS',
    warnCount: 3,

    // ========================================
    // 👤 USER SETTINGS (saved settings > env > default)
    // ========================================

    // Bot Identity
    botName: getSetting('botName', settings.botName || '⚡ REAPER-XMD'),
    botOwner: getSetting('botOwner', settings.botOwner || 'Amon'),
    ownerNumber: getSetting('ownerNumber', settings.ownerNumber || '254138300850'),
    author: getSetting('author', settings.author || 'Amon'),
    packname: getSetting('packname', settings.packname || '⚡ REAPER-XMD'),
    description: getSetting('description', settings.description || 'High performance multi-device WhatsApp bot'),

    // Bot Config
    prefixes: _prefixes,
    prefix: _prefixes[0] || '',
    commandMode: getSetting('commandMode', settings.commandMode || 'public'),
    timeZone: getSetting('timezone', settings.timezone || 'Africa/Nairobi'),

    // Links
    channelLink: getSetting('channelLink', settings.channelLink || 'https://whatsapp.com/channel/0029VbDyZnG7NoZzRQbTHY0z'),
    channelJid: getSetting('channelJid', settings.channelJid || '120363412640750582@newsletter'),
    channelName: getSetting('channelName', settings.channelName || 'REAPER-XMD'),
    updateZipUrl: getSetting('updateZipUrl', 'https://github.com/amondev254/REAPER-XMD/archive/refs/heads/main.zip'),
    ytChannel: 'Amon',

    // Session
    sessionId: settings.sessionId || '',
    pairingNumber: getSetting('pairingNumber', settings.pairingNumber || ''),

    // ========================================
    // 💾 DATABASE SETTINGS
    // ========================================

    dbType: dbType,
    dbUrl: dbUrl,

    // Also keep individual URLs for compatibility
    postgresUrl: settings.postgresUrl || '',
    mongoUrl: settings.mongoUrl || '',
    mysqlUrl: settings.mysqlUrl || '',
    sqliteUrl: settings.dbUrl || '',

    // ========== Performance ==========
    port: PORT,
    maxStoreMessages: Number(settings.maxStoreMessages) || 20,
    tempCleanupInterval: Number(settings.tempCleanupInterval) || 1 * 60 * 60 * 1000,
    storeWriteInterval: Number(settings.storeWriteInterval) || 10000,

    // API Keys
    giphyApiKey: settings.giphyApiKey || 'qnl7ssQChTdPjsKta2Ax2LMaGXz303tq',
    removeBgKey: settings.removeBgKey || '',

    // ========================================
    // 🌐 EXTERNAL APIs
    // ========================================

    APIs: {
        xteam: 'https://api.xteam.xyz',
        dzx: 'https://api.dhamzxploit.my.id',
        lol: 'https://api.lolhuman.xyz',
        violetics: 'https://violetics.pw',
        neoxr: 'https://api.neoxr.my.id',
        zenzapis: 'https://zenzapis.xyz',
        akuari: 'https://api.akuari.my.id',
        akuari2: 'https://apimu.my.id',
        nrtm: 'https://fg-nrtm.ddns.net',
        fgmods: 'https://api-fgmods.ddns.net'
    },
    APIKeys: {
        'https://api.xteam.xyz': 'd90a9e986e18778b',
        'https://api.lolhuman.xyz': '85faf717d0545d14074659ad',
        'https://api.neoxr.my.id': 'yourkey',
        'https://violetics.pw': 'beta',
        'https://zenzapis.xyz': 'yourkey',
        'https://api-fgmods.ddns.net': 'fg-dylux'
    }
};

// Runtime setter: update config and save to data/settings.json
config.saveSetting = (key, value) => {
    setSetting(key, value);
    if (key === 'prefixes') {
        const list = parsePrefixes(value);
        if (list) {
            config.prefixes = list;
            config.prefix = list[0] || '';
        }
    }
    else if (key in config) {
        config[key] = value;
    }
    return value;
};

// Debug log - SHOW DATABASE INFO
console.log('========================================');
console.log('✅ CONFIGURATION LOADED');
console.log(`🤖 Bot: ${config.botName}`);
console.log(`📦 Version: ${config.version} (${config.library})`);
console.log(`🔑 Session: ${config.sessionId ? 'Present ✅' : config.pairingNumber ? 'Pairing Mode 📱' : 'Terminal pairing'}`);
console.log('📱 Owner: linked number (read from the paired session)');
console.log(`📣 Channel: ${config.channelLink}`);
console.log(`📥 Auto-join newsletter: ${config.channelJid}`);
console.log(`🔤 Prefix: ${config.prefixes.length ? config.prefixes.join(', ') : 'none'}`);
console.log(`⏰ Timezone: ${config.timeZone}`);
console.log(`🌐 Mode: ${config.commandMode}`);
console.log(`💾 Database: ${config.dbType}`);
console.log(`🚀 Port: ${config.port}`);
console.log('========================================');

export default config;
