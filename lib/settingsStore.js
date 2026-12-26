// lib/settingsStore.js
// Persistent global settings for REAPER-XMD.
// Values are saved in data/settings.json and survive restarts,
// the same way AMON-XMD keeps its settings in its database.
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');

let cache = null;

function load() {
    if (cache) return cache;
    try {
        if (fs.existsSync(SETTINGS_FILE)) {
            const raw = fs.readFileSync(SETTINGS_FILE, 'utf8');
            const parsed = JSON.parse(raw);
            cache = parsed && typeof parsed === 'object' ? parsed : {};
        }
        else {
            cache = {};
        }
    }
    catch {
        cache = {};
    }
    return cache;
}

function save() {
    try {
        if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
        const tmp = `${SETTINGS_FILE}.tmp`;
        fs.writeFileSync(tmp, JSON.stringify(cache || {}, null, 2));
        fs.renameSync(tmp, SETTINGS_FILE);
    }
    catch (e) {
        console.error('[SETTINGS] Failed to save settings:', e.message);
    }
}

export function getSetting(key, fallback) {
    const data = load();
    return data[key] !== undefined ? data[key] : fallback;
}

export function setSetting(key, value) {
    load();
    cache[key] = value;
    save();
    return value;
}

export function getAllSettings() {
    return { ...load() };
}

export function resetSetting(key) {
    load();
    if (key in cache) {
        delete cache[key];
        save();
    }
}

// Normalise a prefix list from ".,!/" or ['.', '!'] or "none"
export function parsePrefixes(value) {
    if (value === undefined || value === null) return null;
    if (Array.isArray(value)) {
        const list = value.map(p => String(p).trim()).filter(Boolean);
        return list.length ? list : [];
    }
    const text = String(value).trim();
    if (!text) return null;
    if (/^(none|noprefix|no)$/i.test(text)) return [];
    // ". / ;" -> split on spaces. ".,!/" or ".,/;'" -> each symbol is a prefix.
    const list = /\s/.test(text)
        ? text.split(/\s+/).map(p => p.trim()).filter(Boolean)
        : Array.from(text).filter(ch => ch !== ',');
    return list;
}

export default { getSetting, setSetting, getAllSettings, resetSetting, parsePrefixes };
