# Changelog

## 3.4.0

- **Developer details updated:** owner/developer number is `+254138300850`, and the official channel link is `https://whatsapp.com/channel/0029VbDyZnG7NoZzRQbTHY0z`. These are now the defaults in `config.js`, `settings.js`, `.env.example`, `app.json`, `render.yaml`, `fly.toml`, the owner contact vCard, the menu buttons and the README.
- **Auto-join channel:** when the bot connects, it follows newsletter `120363412640750582@newsletter` with `sock.newsletterFollow()` (AMON-BAILEYS). A failure is logged as a warning and does not stop the bot. You can change it with env `CHANNEL_JID`.
- **Channel label:** forwarded newsletter labels and welcome/goodbye channel IDs now point to the new channel JID, and the channel name is `REAPER-XMD`.

## 3.3.0

- **View-once, checked against AMON-XMD and KnightBot-Mini:**
  - Arrival cache: the bot now saves view-once media by message id the moment it arrives. `.vv` and `.vv2` use this cache first, so they still work after WhatsApp strips the keys.
  - Media download now retries 3 times (CDN timeouts).
  - More formats: `imageMessageV1/V2`, `videoMessageV1/V2`, `audioMessageV1/V2`, `ptvMessage`, and media flagged `viewOnce: true`.
  - Fallback order for `.vv` / `.vv2`: arrival cache -> keys in the quoted message -> stored message -> sender copy from `handleViewOnce`.
  - New aliases for `.vv`: `readvo`, `readviewonce`, `read`. `.vv` now says when a quoted message is not view-once.
  - `.antiviewonce` stays global (DMs + groups), saved in `data/settings.json`, and sends media + note to the linked number DM.
- **Full LID mapping like AMON-XMD:** `lib/lidResolver.js` is now identical to AMON-XMD (plus the `session` folder). The message handler now also maps the quoted sender and all `mentionedJid` entries from `@lid` to phone numbers, and view-once captions show the phone number instead of the LID.
- **New commands from AMON-XMD (23):**
  - Group: `.promoteall` (`pall`), `.demoteall` (`dall`), `.open` / `.close` (with timer like `.open 10m`), `.tagadmins`, `.rules`, `.resetwarn`, `.setwarncount`. `.warn` now uses the saved warn limit.
  - Owner: `.powner` (promote the linked owner to admin).
  - General: `.advice`, `.catfact`, `.country`, `.support`, `.base64decode` (`unbase64`).
  - Tools: `.age`, `.bmi`, `.hash`, `.hex`, `.password`, `.shorten`.
  - Games: `.coinflip`, `.slots`, `.guess`.
- Version bumped to 3.3.0.

## 3.2.0

Closer to AMON-XMD: same menu style, core features, README layout and a new bot image.

- **New bot image:** added `reaper-xmd.jpg` (README) and `assets/reaper-xmd.jpg` (menu image).
- **AMON-XMD style menu:** `.menu` is now interactive like AMON-XMD. It shows a numbered category list; reply with a number to open that category. `.menu <category>` and `.menu <command>` still work. New `.fullmenu` lists every command by category. `.ownermenu` uses the same box style.
- **Auto AI:** new `.autoai on|off` (aliases `groqai`, `aibot`, `autogpt`). It answers all DMs, and in groups it answers when someone mentions or quotes the bot. It uses the same provider chain as the other AI commands (`GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, Pollinations).
- **AFK:** new `.afk [reason]` (aliases `away`, `brb`). The bot tells people who mention or quote an AFK user, and welcomes the user back when they talk again. Saved in `data/settings.json`.
- **Autolike alias:** `.autostatus` now also answers to `.autolike`, like AMON-XMD.
- **README:** new AMON-XMD style layout with the new bot image, badges, feature table and command list.
- Version bumped to 3.2.0.

## 3.1.0

- **View-once like AMON-XMD:** the watcher now uses `handleViewOnce` from AMON-BAILEYS. It catches view-once photos, videos and voice notes in DMs and groups, recovers media without keys from the sender copy, and sends the note + media to the owner DM (the linked number). `.vv` and `.vv2` also use the saved sender copy as a fallback.
- **Antiviewonce in all chats:** `.antiviewonce on|off` is now a global owner setting saved in `data/settings.json`. It works in DMs and groups (no longer group-only or admin-only). Aliases: `antivv`, `autovv`, `avv`.
- **Owner is the linked number:** `lib/isOwner.js` now reads the owner from the paired session number (`sock.user`), like AMON-XMD. `OWNER_NUMBER` is no longer used to grant owner access. Sudo users still work with `.sudo`; strict owner commands accept only the linked number.
- **Plugin folders like AMON-XMD:** all plugins are sorted into category folders under `plugins/` (`Owner`, `Group`, `General`, `Tools`, `Downloader`, `AI`, `Settings`-style folders, and so on). Owner commands live in `plugins/Owner/`. The loader reads subfolders, and the watcher reloads changed files inside subfolders.
- New `.ownermenu` command lists the owner commands.
- `.delplugin` now finds plugins in all subfolders. `.owner` shows the linked number.
- Version bumped to 3.1.0.

## 3.0.0

Rebuilt REAPER-XMD on the same engine as AMON-XMD. Repo moved to `amondev254/REAPER-XMD`.

- **AMON-BAILEYS:** the bot now runs on `github:amondev254/amon-baileys#main` (our fixed Baileys). A `prestart` patch (`patch-baileys.js`) fixes the event-buffer crash and the placeholder-resend crash on every start.
- **Terminal pairing:** the bot no longer needs a session ID. Run `npm start`, type your number at `> Your number:`, and enter the code in WhatsApp. Session ID websites keep crashing, so this is now the main way. If your host has no terminal, set env `PAIRING_NUMBER`.
- **No more crash loop:** a missing or dead session no longer exits the process. A logged-out, replaced or invalid session is marked dead and cleared, then the bot waits for terminal pairing again.
- **LID mapping like AMON-XMD:** added `lib/lidResolver.js`. LID senders are mapped to real phone numbers with the cache, the session `lid-mapping-` files, `signalRepository.lidMapping`, group metadata and quoted messages. The bot also listens to `lid-mapping.update`.
- **Persistent settings:** added `lib/settingsStore.js`. Prefixes, bot mode and bot name are saved in `data/settings.json` and loaded on start, so they stay the way you set them after a restart. `setprefix` now supports one or more prefixes and `setprefix none` (no-prefix mode).
- **View-once fixed:** new `lib/viewOnce.js` and the AMON-XMD flow. `.vv` (aliases `viewonce`, `viewmedia`, `retrieve`, `rvo`) now works with `viewOnceMessageV2`, `viewOnceMessageV2Extension`, image, video and audio. `.vv2` sends the media to the bot DM. `.antiviewonce` now auto-saves and reveals view-once messages with the AMON-BAILEYS `handleViewOnce` watcher.
- New command `.changelog` (aliases `updatelist`, `updates`, `whatsnew`, `version`).
- New command `.deploy` shows how to deploy and pair from the terminal.
- **Fixes:** missing `pino` dependency added; expired-session double save fixed; `connection.update` handlers cleaned up; memory watchdog now prunes caches instead of exiting the process; `/` status page footer tag fixed; auto-recovery no longer uses `process.exit` loops.
- Version bumped to `3.0.0`.

## 2.2.0

- Previous REAPER-XMD release on `AmonTech1/REAPER-XMD`.
- Session ID download, multi-device Baileys, 350+ plugin commands.
