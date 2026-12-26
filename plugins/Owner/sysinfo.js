import { exec } from 'child_process';
import { promisify } from 'util';
import os from 'os';
import { fakeSender } from '../../lib/messageConfig.js';
import config from '../../config.js';

const execAsync = promisify(exec);

export default {
    command: 'sysinfo',
    aliases: ['system', 'serverstats', 'serverinfo'],
    category: 'owner',
    description: 'Show detailed server system information',
    usage: '.sysinfo',
    ownerOnly: true,
    isPrefixless: false,
    handler: async (sock, message, args, context) => {
        const { chatId } = context;

        try {
            // Memory via os module
            const totalMem = os.totalmem();
            const freeMem = os.freemem();
            const usedMem = totalMem - freeMem;
            const toMB = (b) => (b / 1024 / 1024).toFixed(0);
            const toGB = (b) => (b / 1024 / 1024 / 1024).toFixed(2);
            
            const memTotal = totalMem > 1073741824 ? `${toGB(totalMem)} GB` : `${toMB(totalMem)} MB`;
            const memUsed = usedMem > 1073741824 ? `${toGB(usedMem)} GB` : `${toMB(usedMem)} MB`;
            const memFree = freeMem > 1073741824 ? `${toGB(freeMem)} GB` : `${toMB(freeMem)} MB`;
            const memPercent = ((usedMem / totalMem) * 100).toFixed(1);

            // Disk via df
            let diskTotal = 'N/A', diskUsed = 'N/A', diskFree = 'N/A', diskPct = 'N/A';
            try {
                const diskOut = (await execAsync('df -h /')).stdout.trim();
                const diskVals = diskOut.split('\n')[1]?.split(/\s+/) || [];
                diskTotal = diskVals[1] || 'N/A';
                diskUsed = diskVals[2] || 'N/A';
                diskFree = diskVals[3] || 'N/A';
                diskPct = diskVals[4] || 'N/A';
            } catch {}

            // Bot uptime
            const uptimeSec = Math.floor(process.uptime());
            const uptimeDays = Math.floor(uptimeSec / 86400);
            const uptimeHrs = Math.floor((uptimeSec % 86400) / 3600);
            const uptimeMins = Math.floor((uptimeSec % 3600) / 60);
            const uptimeSecs = uptimeSec % 60;
            
            let uptimeOut = '';
            if (uptimeDays > 0) uptimeOut += `${uptimeDays}d `;
            if (uptimeHrs > 0) uptimeOut += `${uptimeHrs}h `;
            if (uptimeMins > 0) uptimeOut += `${uptimeMins}m `;
            uptimeOut += `${uptimeSecs}s`;

            // CPU
            const cpus = os.cpus();
            const cpuModel = cpus[0]?.model?.trim() || 'Unknown';
            const cpuCores = cpus.length;
            const loadAvg = os.loadavg().map(l => l.toFixed(2)).join(', ');

            // Platform
            const platform = os.platform();
            const arch = os.arch();
            const nodeVer = process.version;
            const hostname = os.hostname();

            // Memory bar
            const barLength = 20;
            const filled = Math.round((usedMem / totalMem) * barLength);
            const memBar = '█'.repeat(filled) + '░'.repeat(barLength - filled);

            const text = `╭━━━ ⟮ ${config.botName || '★彡 [ ℝ𝔼𝔸ℙ𝔼ℝ 𝕏𝕄𝔻 ] 彡★'} ⟯━━━━━━┈⊷
┃│ 🖥️ *SYSTEM INFORMATION*
┃│
┃│ 🏠 *Host:* ${hostname}
┃│ 🐧 *OS:* ${platform} (${arch})
┃│ ⏱️ *Uptime:* ${uptimeOut}
┃│ 📦 *Node:* ${nodeVer}
┃│
┃│━━━━━━ 🧠 CPU ━━━━━━
┃│ 🔧 *Model:* ${cpuModel}
┃│ ⚙️ *Cores:* ${cpuCores}
┃│ 📊 *Load:* ${loadAvg}
┃│
┃│━━━━━━ 💾 MEMORY ━━━━━━
┃│ 📦 *Total:* ${memTotal}
┃│ 🔴 *Used:* ${memUsed} (${memPercent}%)
┃│ 🟢 *Free:* ${memFree}
┃│ 📊 *Usage:* 
┃│ [${memBar}] ${memPercent}%
┃│
┃│━━━━━━ 💿 DISK (/) ━━━━━━
┃│ 📦 *Total:* ${diskTotal}
┃│ 🔴 *Used:* ${diskUsed} (${diskPct})
┃│ 🟢 *Free:* ${diskFree}
╰━━━━━━━━━━━━━━━━━━┈⊷

_⚡ Powered by ${config.botName || 'Anon MD'}_`;

            await sock.sendMessage(chatId, {
                text: text
            }, { quoted: fakeSender });

        } catch (error) {
            console.error('Sysinfo error:', error);
            await sock.sendMessage(chatId, {
                text: `❌ Failed to get system info: ${error.message}`
            }, { quoted: fakeSender });
        }
    }
};