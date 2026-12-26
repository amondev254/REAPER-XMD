// ./lib/session.js
import { fileURLToPath } from 'url';
import path, { dirname } from 'path';
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
import fs from 'fs';
import { File } from 'megajs';

/**
 * Save credentials from Mega.nz or Base64 string to session/ folder
 * @param {string} txt - Session ID in format: "REAPER-XMD:FILE_ID" or "REAPER-XMD:base64data" or "benzo~FILE_ID"
 */
async function SaveCreds(txt) {
    const __dirname = path.dirname(__filename);
    
    // Clean the input: remove spaces and trim
    let cleanTxt = txt.trim().replace(/\s+/g, '');
    
    // Check if it's a Base64 session (REAPER-XMD: prefix)
    if (cleanTxt.startsWith('REAPER-XMD:')) {
        return await saveBase64Session(cleanTxt);
    }
    
    // Check if it's a Mega session (REAPER-XMD: or benzo~ prefix)
    if (cleanTxt.startsWith('REAPER-XMD:')) {
        return await saveMegaSession(cleanTxt);
    }
    
    // Check for benzo~ prefix (legacy)
    if (cleanTxt.startsWith('benzo~')) {
        return await saveMegaSession(cleanTxt);
    }
    
    // If no prefix, try to detect by format
    if (cleanTxt.includes('eyJ') || cleanTxt.length > 100) {
        // Looks like Base64
        return await saveBase64Session(`REAPER-XMD:${cleanTxt}`);
    }
    
    // Default: try as Mega
    return await saveMegaSession(`REAPER-XMD:${cleanTxt}`);
}

/**
 * Save Base64 session string - Creates FULL session folder
 */
async function saveBase64Session(txt) {
    try {
        // Extract Base64 part after prefix
        let base64String = txt;
        if (txt.startsWith('REAPER-XMD:')) {
            base64String = txt.replace('REAPER-XMD:', '');
        } else if (txt.startsWith('REAPER-XMD:')) {
            base64String = txt.replace('REAPER-XMD:', '');
        }
        
        // Create session directory
        const sessionDir = path.join(process.cwd(), 'session');
        if (!fs.existsSync(sessionDir)) {
            fs.mkdirSync(sessionDir, { recursive: true });
        }
        
        // Decode Base64 to JSON
        let credsData;
        try {
            // Try to parse as JSON first (if it's already JSON string)
            credsData = JSON.parse(base64String);
        } catch (e) {
            // If not JSON, try Base64 decode
            try {
                const decoded = Buffer.from(base64String, 'base64').toString('utf-8');
                credsData = JSON.parse(decoded);
            } catch (e2) {
                // If Base64 decode fails, try URL-safe Base64
                try {
                    const urlSafe = base64String.replace(/-/g, '+').replace(/_/g, '/');
                    const decoded = Buffer.from(urlSafe, 'base64').toString('utf-8');
                    credsData = JSON.parse(decoded);
                } catch (e3) {
                    throw new Error('Invalid Base64 session data');
                }
            }
        }
        
        // Validate required fields
        if (!credsData.noiseKey || !credsData.signedIdentityKey || !credsData.signedPreKey) {
            throw new Error('Invalid session data: missing required fields');
        }
        
        // Write creds.json
        const credsPath = path.join(sessionDir, 'creds.json');
        fs.writeFileSync(credsPath, JSON.stringify(credsData, null, 2));
        
        // ========== CREATE APP-STATE-SYNC-KEY FILES ==========
        // These are required for the session to work properly
        try {
            // Generate app-state-sync-key files if they don't exist
            const syncKeysDir = path.join(sessionDir, 'app-state-sync-key-');
            if (!fs.existsSync(syncKeysDir)) {
                fs.mkdirSync(syncKeysDir, { recursive: true });
            }
            
            // Check if we have app-state-sync-key data in the creds
            if (credsData.appStateSyncKeyData) {
                const keyData = credsData.appStateSyncKeyData;
                const keyFiles = [
                    'app-state-sync-key-1.json',
                    'app-state-sync-key-2.json',
                    'app-state-sync-key-3.json'
                ];
                
                for (const keyFile of keyFiles) {
                    const keyPath = path.join(sessionDir, keyFile);
                    if (!fs.existsSync(keyPath)) {
                        fs.writeFileSync(keyPath, JSON.stringify({
                            keyId: keyFile,
                            keyData: keyData || {}
                        }, null, 2));
                    }
                }
            }
        } catch (e) {
            console.log('⚠️ Could not create app-state-sync-key files:', e.message);
        }
        
        console.log('✅ Session loaded successfully from Base64');
        return true;
        
    } catch (error) {
        console.error('❌ Base64 session load failed:', error.message);
        throw error;
    }
}

/**
 * Save Mega.nz session - Creates FULL session folder
 */
async function saveMegaSession(txt) {
    try {
        // Extract file ID
        let fileId = txt;
        
        // Remove REAPER-XMD: prefix
        if (txt.startsWith('REAPER-XMD:')) {
            fileId = txt.replace('REAPER-XMD:', '');
        }
        // Remove REAPER-XMD: prefix (if someone uses it for mega)
        else if (txt.startsWith('REAPER-XMD:')) {
            fileId = txt.replace('REAPER-XMD:', '');
        }
        // Remove benzo~ prefix (legacy)
        else if (txt.startsWith('benzo~')) {
            fileId = txt.replace('benzo~', '');
        }
        
        // Create session directory
        const sessionDir = path.join(process.cwd(), 'session');
        if (!fs.existsSync(sessionDir)) {
            fs.mkdirSync(sessionDir, { recursive: true });
        }
        
        // Mega.nz download
        const file = File.fromURL(`https://mega.nz/file/${fileId}`);
        
        // Load file attributes
        await new Promise((resolve, reject) => {
            file.loadAttributes((err) => {
                if (err) {
                    reject(new Error(`Failed to load Mega.nz file: ${err.message}`));
                    return;
                }
                resolve();
            });
        });
        
        // Download the file
        const data = await new Promise((resolve, reject) => {
            file.download((err, data) => {
                if (err) {
                    reject(new Error(`Failed to download: ${err.message}`));
                    return;
                }
                resolve(data);
            });
        });
        
        // Validate JSON
        let credsData;
        try {
            credsData = JSON.parse(data.toString());
        } catch (e) {
            throw new Error("Invalid session file from Mega");
        }
        
        // Write creds.json
        const credsPath = path.join(sessionDir, 'creds.json');
        fs.writeFileSync(credsPath, data);
        
        // ========== CREATE APP-STATE-SYNC-KEY FILES ==========
        try {
            // Generate app-state-sync-key files if they don't exist
            const syncKeysDir = path.join(sessionDir, 'app-state-sync-key-');
            if (!fs.existsSync(syncKeysDir)) {
                fs.mkdirSync(syncKeysDir, { recursive: true });
            }
            
            // Check if we have app-state-sync-key data in the creds
            if (credsData.appStateSyncKeyData) {
                const keyData = credsData.appStateSyncKeyData;
                const keyFiles = [
                    'app-state-sync-key-1.json',
                    'app-state-sync-key-2.json',
                    'app-state-sync-key-3.json'
                ];
                
                for (const keyFile of keyFiles) {
                    const keyPath = path.join(sessionDir, keyFile);
                    if (!fs.existsSync(keyPath)) {
                        fs.writeFileSync(keyPath, JSON.stringify({
                            keyId: keyFile,
                            keyData: keyData || {}
                        }, null, 2));
                    }
                }
            }
        } catch (e) {
            console.log('⚠️ Could not create app-state-sync-key files:', e.message);
        }
        
        console.log('✅ Session loaded successfully from Mega.nz');
        return true;
        
    } catch (error) {
        console.error('❌ Mega session load failed:', error.message);
        throw error;
    }
}

export default SaveCreds;