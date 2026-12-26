import fs from 'fs';
import path from 'path';
const DATA_DIR = path.join(process.cwd(), 'data');
const defaults = {
    'autoStatus.json': { enabled: true },
    'autoread.json': { enabled: true },
    'autotyping.json': { enabled: true },
    'pmblocker.json': { enabled: true },
    'anticall.json': { enabled: true },
    'stealthMode.json': { enabled: true },
    'autoBio.json': { enabled: true, customBio: null },
    'autoReaction.json': { enabled: true },
    'messageCount.json': { isPublic: true, messageCount: {} },
    'userGroupData.json': {
        users: [], groups: [], antilink: {}, antibadword: {},
        warnings: {}, sudo: [], welcome: {}, goodbye: {},
        chatbot: {}, autoReaction: true
    },
    'banned.json': [],
    'warnings.json': {},
    'notes.json': {},
    'owner.json': [],
    'premium.json': [],
    'autoAi.json': {},
    'antidelete.json': { enabled: true },
    'antilink.json': {},
    'antibadword.json': {},
    'antispam.json': { groups: {} },
    'autoreplies.json': { enabled: true, replies: [] },
    'schedules.json': [],
    'polls.json': { polls: [] },
    'baileys_store.json': {},
};
if (!fs.existsSync(DATA_DIR))
    fs.mkdirSync(DATA_DIR, { recursive: true });
for (const [file, value] of Object.entries(defaults)) {
    const filePath = path.join(DATA_DIR, file);
    fs.writeFileSync(filePath, JSON.stringify(value, null, 2));
    console.log(`✅ Reset: ${file}`);
}
console.log('\n✅ All data files reset to defaults!');
