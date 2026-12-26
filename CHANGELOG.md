# Changelog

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
