// plugins/settingsManager.js
// Small sync helper used by the .settings command.
// Reads saved setting files from ./data/<name>.json (same files store.saveSetting writes).
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
let cache = {};

function loadAll() {
    cache = {};
    try {
        if (!fs.existsSync(DATA_DIR)) return cache;
        for (const file of fs.readdirSync(DATA_DIR)) {
            if (!file.endsWith('.json')) continue;
            const key = path.basename(file, '.json');
            try {
                cache[key] = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
            }
            catch { /* skip broken file */ }
        }
    }
    catch { /* ignore */ }
    return cache;
}

function getSetting(name) {
    if (!(name in cache)) {
        try {
            const fp = path.join(DATA_DIR, `${name}.json`);
            if (fs.existsSync(fp)) cache[name] = JSON.parse(fs.readFileSync(fp, 'utf8'));
        }
        catch { /* ignore */ }
    }
    return cache[name];
}

export default { loadAll, getSetting };
