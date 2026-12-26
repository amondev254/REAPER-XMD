// settings.js – Default settings read from process.env.
// Saved values in data/settings.json override these, so changes stay after a restart.
export const settings = {
    sessionId: process.env.SESSION_ID || process.env.SESSION || "",
    pairingNumber: process.env.PAIRING_NUMBER || "",
    ownerNumber: process.env.OWNER_NUMBER || "",
    botOwner: process.env.BOT_OWNER || "",
    author: process.env.AUTHOR || "",
    botName: process.env.BOT_NAME || "REAPER-XMD",
    packname: process.env.PACKNAME || "REAPER-XMD",
    description: process.env.BOT_DESCRIPTION || "High performance multi-device WhatsApp bot",
    prefixes: process.env.PREFIXES || ".",
    commandMode: process.env.COMMAND_MODE || "public",
    timezone: process.env.TIMEZONE || "Africa/Nairobi",
    channelLink: process.env.CHANNEL_LINK || "",
    mongoUrl: process.env.MONGO_URL || "",
    postgresUrl: process.env.POSTGRES_URL || "",
    mysqlUrl: process.env.MYSQL_URL || "",
    dbUrl: process.env.DB_URL || "", // for SQLite
    giphyApiKey: process.env.GIPHY_API_KEY || "",
    removeBgKey: process.env.REMOVEBG_KEY || "",
    port: process.env.PORT || 3000,
};

export default settings;
