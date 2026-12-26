// Reaper xmd official
const fakeSender = {
    key: {
        fromMe: false,
        participant: "0@s.whatsapp.net",
        remoteJid: "status@broadcast"
    },
    message: {
        contactMessage: {
            displayName: "© ʀᴇᴀᴘᴇʀ xᴍᴅ ᴏꜰꜰɪᴄɪᴀʟ",
            vcard: `BEGIN:VCARD\nVERSION:3.0\nFN:Reaper xmd official\nORG:Reaper xmd official;\nTEL;type=CELL;type=VOICE;waid=254759006509:+254759006509\nEND:VCARD`
        }
    }
};

// Keep this empty to remove the forward label
const channelInfo = {};

export { channelInfo, fakeSender };