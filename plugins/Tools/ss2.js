import { fakeSender } from '../../lib/messageConfig.js';
import config from '../../config.js';

const API = 'https://prexzyapis.com/ssweb/webss?url=';

function normalizeUrl(input) {
    if (!input) return null;
    let u = input.trim();
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    try {
        const parsed = new URL(u);
        if (!parsed.hostname.includes('.')) return null;
        return parsed.toString();
    } catch { return null; }
}

export default {
    command: 'ss',
    aliases: ['screenshot', 'webss', 'ssweb', 'capture'],
    category: 'tools',
    description: 'Screenshot a website',
    usage: '.ss <url>',
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId } = context;
        const botName = config.botName || '★彡 [ ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻 ] 彡★';

        const target = normalizeUrl(args[0]);

        if (!target) {
            await sock.sendMessage(chatId, {
                text: `╭━━━ ⟮ 📸 ${botName} ⟯━━━━━━┈⊷
┃│ *WEBSITE SCREENSHOT*
┃│
┃│ *Usage:*
┃│ .ss <url>
┃│
┃│ *Examples:*
┃│ .ss https://google.com
┃│ .ss github.com
┃│ .ss https://youtube.com
┃│
┃│ *Note:*
┃│ • Use http:// or https://
┃│ • If no protocol, https:// is assumed
┃│ • Some sites may block screenshots
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`
            }, { quoted: fakeSender });
            return;
        }

        // Send reaction
        await sock.sendMessage(chatId, { 
            react: { text: '📸', key: message.key } 
        }).catch(() => {});

        // Send processing message
        const processingMsg = await sock.sendMessage(chatId, {
            text: `╭━━━ ⟮ ⏳ ${botName} ⟯━━━━━━┈⊷
┃│ *CAPTURING SCREENSHOT*
┃│
┃│ 🌐 ${target}
┃│
┃│ 📥 Fetching website...
┃│ _This may take a few seconds..._
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`
        }, { quoted: fakeSender });

        const apiUrl = API + encodeURIComponent(target);
        const ctrl = new AbortController();
        const timeout = setTimeout(() => ctrl.abort(), 45000);

        try {
            const res = await fetch(apiUrl, { 
                signal: ctrl.signal, 
                headers: { 
                    'User-Agent': 'REAPER-XMD/3.0' 
                } 
            });
            const ct = res.headers.get('content-type') || '';

            // Delete processing message
            try {
                await sock.sendMessage(chatId, { 
                    delete: processingMsg.key 
                });
            } catch {}

            if (!res.ok) {
                await sock.sendMessage(chatId, {
                    text: `⚠️ Screenshot API returned status ${res.status}.\n\nPlease try again later or use a different URL.`
                }, { quoted: fakeSender });
                return;
            }

            // Handle image response
            if (ct.startsWith('image/')) {
                const buf = Buffer.from(await res.arrayBuffer());
                
                // Get domain name for caption
                const domain = new URL(target).hostname;
                
                await sock.sendMessage(chatId, {
                    image: buf,
                    caption: `╭━━━ ⟮ 📸 ${botName} ⟯━━━━━━┈⊷
┃│ *WEBSITE SCREENSHOT*
┃│
┃│ 🌐 ${domain}
┃│ 🔗 ${target}
┃│ 📸 Screenshot captured successfully!
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`
                }, { quoted: fakeSender });
                
                // Success reaction
                await sock.sendMessage(chatId, { 
                    react: { text: '✅', key: message.key } 
                }).catch(() => {});
                return;
            }

            // Handle JSON response
            if (ct.includes('application/json')) {
                try {
                    const j = await res.json();
                    if (j?.url && /^https?:\/\//.test(j.url)) {
                        await sock.sendMessage(chatId, {
                            image: { url: j.url },
                            caption: `╭━━━ ⟮ 📸 ${botName} ⟯━━━━━━┈⊷
┃│ *WEBSITE SCREENSHOT*
┃│
┃│ 🌐 ${new URL(target).hostname}
┃│ 🔗 ${target}
┃│ 📸 Screenshot captured successfully!
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`
                        }, { quoted: fakeSender });
                        
                        await sock.sendMessage(chatId, { 
                            react: { text: '✅', key: message.key } 
                        }).catch(() => {});
                        return;
                    }
                    await sock.sendMessage(chatId, {
                        text: `⚠️ API error: ${j?.error || j?.message || 'unknown'}`
                    }, { quoted: fakeSender });
                    return;
                } catch {
                    await sock.sendMessage(chatId, {
                        text: '⚠️ Failed to parse API response.'
                    }, { quoted: fakeSender });
                    return;
                }
            }

            await sock.sendMessage(chatId, {
                text: `⚠️ Unexpected response type from screenshot API (${ct}).`
            }, { quoted: fakeSender });

        } catch (err) {
            // Delete processing message if still there
            try {
                await sock.sendMessage(chatId, { 
                    delete: processingMsg.key 
                });
            } catch {}

            if (err.name === 'AbortError') {
                await sock.sendMessage(chatId, {
                    text: `╭━━━ ⟮ ⏱️ ${botName} ⟯━━━━━━┈⊷
┃│ *REQUEST TIMEOUT*
┃│
┃│ ⏱️ Screenshot request timed out.
┃│
┃│ *Possible reasons:*
┃│ • The website is slow
┃│ • The site is large
┃│ • Network congestion
┃│
┃│ 💡 *Try:*
┃│ • Wait a moment and try again
┃│ • Use a simpler URL
┃│ • Try a different website
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${botName}_`
                }, { quoted: fakeSender });
            } else {
                await sock.sendMessage(chatId, {
                    text: `⚠️ Screenshot failed: ${err.message || 'Unknown error'}`
                }, { quoted: fakeSender });
            }
        } finally {
            clearTimeout(timeout);
        }
    }
};