<div align="center">
  <img src="reaper-xmd.jpg" width="240" alt="REAPER-XMD" />

  <img src="https://readme-typing-svg.demolab.com?font=Orbitron&weight=900&size=42&pause=1200&color=F59E0B&center=true&vCenter=true&width=520&height=90&lines=REAPER-XMD;V3.4.0" alt="REAPER-XMD" />

  <sub><b>WHATSAPP BOT</b> &nbsp;•&nbsp; KENYA 🇰🇪 &nbsp;•&nbsp; POWERED BY AMON-BAILEYS</sub>

  <br/><br/>

  <a href="https://github.com/amondev254/REAPER-XMD/stargazers"><img src="https://img.shields.io/github/stars/amondev254/REAPER-XMD?style=for-the-badge&color=F59E0B&logo=github&logoColor=white&label=" alt="Stars" /></a>
  <a href="https://github.com/amondev254/REAPER-XMD/fork"><img src="https://img.shields.io/badge/-FORK-F59E0B?style=for-the-badge&logo=git&logoColor=white" alt="Fork" /></a>
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/-CHANGELOG-181717?style=for-the-badge&logo=gitbook&logoColor=white" alt="Changelog" /></a>
  <a href="https://github.com/amondev254/amon-baileys"><img src="https://img.shields.io/badge/-AMON--BAILEYS-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="Library" /></a>
</div>

---

### ⚡ What it is

**REAPER-XMD** is a self-hosted WhatsApp bot. It works on multi-device and runs on your own number. It is built like **AMON-XMD**: same AMON-BAILEYS engine, same menu style, same terminal pairing, same LID mapping, same saved settings, same owner rule (the linked number is the owner), and 350+ commands in AMON-XMD-style category folders.

### 🚀 Start in 3 steps

1. **Fork** this repo.
2. **Put the bot on your host** (panel, Render, Railway, Koyeb, Heroku, or VPS).
3. **Link your number from the terminal** (best way — session ID websites keep crashing):

```bash
npm install
npm start
```

When you see `> Your number:`, type your full number with country code (example `254712345678`). Copy the pairing code. On your phone open WhatsApp → **Linked devices** → **Link a device** → **Link with phone number instead**, then type the code.

You can also use env `SESSION` or `session.json` if you already have a session ID. If your host has no terminal, set env `PAIRING_NUMBER` to your number and read the pairing code in the logs.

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

No terminal on your host? Set env `PAIRING_NUMBER=254712345678`, start the bot, and read the pairing code in the logs.

In the bot chat, use `.deploy` to see these steps again, and `.changelog` to see all updates.

---

### ✨ Features

| 🤖 | 🛡️ | 🧰 |
|:--|:--|:--|
| Interactive `.menu` (reply with a number) | Anti-view-once (DMs + groups) | 350+ commands in folders |
| Auto read & reply | Anti-link / anti-badword | Sticker, QR & media tools |
| Auto AI (`.autoai`) | Anti-delete / anti-sticker | AI chat & image tools |
| AFK tracker (`.afk`) | Anti-call / anti-spam | Downloads & search |
| Auto status view & like | Admin: welcome / warn / kick | Games, fun & reactions |
| Modes & multi or no prefix | Owner is the linked number | Logos, editing & tools |
| `.fullmenu`, `.ownermenu` | Settings saved across restarts | Group & privacy tools |

### 🧭 Main commands

| Command | What it does |
|:--|:--|
| `.menu` | Interactive menu. Reply with a number to open a category. |
| `.fullmenu` | Full command list by category. |
| `.ownermenu` | Owner-only commands. |
| `.antiviewonce on\|off` | Save view-once photos, videos and voice notes from DMs and groups to your DM. |
| `.vv` / `.vv2` | Reveal a quoted view-once. `.vv2` sends it to your DM. |
| `.autoai on\|off` | Auto AI replies in DMs, and in groups on mention or reply. |
| `.afk [reason]` | Set AFK. People who mention you get an AFK note. |
| `.autostatus on\|off` | Auto view and like statuses (also `.autolike`). |
| `.setprefix`, `.mode`, `.setbotname` | Saved settings that stay after a restart. |
| `.sudo add\|del\|list` | Manage sudo users. Only the linked number can do this. |
| `.open` / `.close` | Open or close the group. Add a timer: `.open 10m`. |
| `.promoteall` / `.demoteall` | Promote or demote all members/admins. |
| `.rules`, `.setwarncount`, `.resetwarn` | Group rules and warning limit. |
| `.powner`, `.tagadmins` | Promote the owner to admin; tag all admins. |
| `.age`, `.bmi`, `.hash`, `.hex`, `.password`, `.shorten` | Small tools. |
| `.advice`, `.catfact`, `.country`, `.base64decode` | Fun and info. |
| `.coinflip`, `.slots`, `.guess` | Games. |
| `.deploy`, `.changelog` | Deploy steps and update list. |

### 📁 Plugin folders

Plugins are sorted like AMON-XMD. Owner commands are in `plugins/Owner/`; the rest are in `plugins/Group`, `plugins/General`, `plugins/Tools`, `plugins/Downloader`, `plugins/AI`, and more.

### 🔗 Links

- 👤 **Developer:** +254138300850 (WhatsApp)
- 📣 **Channel:** https://whatsapp.com/channel/0029VbDyZnG7NoZzRQbTHY0z
- 📥 **Auto-join:** the bot joins channel `120363412640750582@newsletter` when it connects.
- 📦 **Bot:** https://github.com/amondev254/REAPER-XMD
- 🧩 **Library:** https://github.com/amondev254/amon-baileys
- 📋 **Changelog:** [CHANGELOG.md](CHANGELOG.md)

### ⚠️ Safety

> For educational use only. Use a secondary number. Do not spam. Use private mode to lower ban risk.

<div align="center">
  <sub>Built with ❤️ on <b>AMON-BAILEYS</b> 🇰🇪</sub>
</div>
