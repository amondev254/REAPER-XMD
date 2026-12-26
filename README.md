<div align="center">

# ⚡ REAPER-XMD

**WHATSAPP BOT • KENYA 🇰🇪 • POWERED BY AMON-BAILEYS**

[![Stars](https://img.shields.io/github/stars/amondev254/REAPER-XMD?style=for-the-badge&color=F59E0B&logo=github&logoColor=white)](https://github.com/amondev254/REAPER-XMD/stargazers)
[![Fork](https://img.shields.io/badge/-FORK-F59E0B?style=for-the-badge&logo=git&logoColor=white)](https://github.com/amondev254/REAPER-XMD/fork)
[![Changelog](https://img.shields.io/badge/-CHANGELOG-181717?style=for-the-badge&logo=gitbook&logoColor=white)](CHANGELOG.md)

</div>

---

### ⚡ What it is

**REAPER-XMD** (v3.0.0) is a self-hosted WhatsApp bot. It runs on multi-device and works on your own number. It uses **AMON-BAILEYS** (`github:amondev254/amon-baileys`) and the same core ideas as **AMON-XMD**: terminal pairing, LID mapping, and settings that stay after a restart.

### 🚀 Start in 3 steps

1. **Fork** this repo.
2. **Put the bot on your host** (panel, Render, Railway, Koyeb, Heroku, or VPS).
3. **Link your number from the terminal** (best way — session ID websites keep crashing):

```bash
npm install
npm start
```

When you see `> Your number:`, type your full number with country code (example `254712345678`). Copy the pairing code. On your phone open WhatsApp → **Linked devices** → **Link a device** → **Link with phone number instead**, then type the code.

If your host has no terminal, set env `PAIRING_NUMBER` to your number and read the pairing code in the logs.

You can still set env `SESSION` or `SESSION_ID` if you already have a session ID. A dead session is cleared and the bot goes back to terminal pairing.

<sub>Port: <code>3000</code> (<code>PORT</code> env changes it). Keep your number, session ID and session folder secret.</sub>

---

### 🧪 Terminal deployment (no session website)

1. Fork `amondev254/REAPER-XMD` and open your host (panel, Render, Railway, Koyeb or VPS).
2. Open the terminal or SSH in.
3. Run:

```bash
npm install
npm start
```

4. Wait for `> Your number:`.
5. Type your full number with country code, for example `254712345678`, and press Enter.
6. The terminal shows your pairing code.
7. On your phone: WhatsApp → **Linked devices** → **Link a device** → **Link with phone number instead** → type the code.
8. The bot connects. Keep the `session` folder.

In the bot chat, use `.deploy` to see these steps again, and `.changelog` to see all updates.

---

### 💾 Settings that stay after a restart

Settings you change with commands are saved in `data/settings.json` and loaded again on every start:

- `.setprefix .,!/` — set one or more prefixes
- `.setprefix none` — commands work without a prefix
- `.setbotname New Name` — change the bot name
- `.mode public|private|groups|inbox|self` — change the bot mode

---

### 🔗 Links

- 📦 **Bot:** https://github.com/amondev254/REAPER-XMD
- 🧩 **Library:** https://github.com/amondev254/amon-baileys
- 📋 **Changelog:** [CHANGELOG.md](CHANGELOG.md)
- 🧭 **Old repo:** https://github.com/AmonTech1/REAPER-XMD

### ⚠️ Safety

> For educational use only. Use a secondary number. Do not spam. Use private mode to lower ban risk.

<div align="center">
  <sub>Built with ❤️ by <b>Amon</b> (amondev254) 🇰🇪</sub>
</div>
