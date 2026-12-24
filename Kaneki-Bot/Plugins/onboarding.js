import fs from 'fs';
import { config } from '../config.js';

const settingsPath = './data/settings.json';
const spamTracker = new Map();

export async function checkBotOnboardingAndSpam(sock, m) {
    if (m.key.fromMe) return { blocked: false };
    const sender = m.key.participant || m.key.remoteJid;
    const now = Date.now();

    // Anti-spam: máximo 5 mensajes en 6 segundos
    const history = (spamTracker.get(sender) || []).filter((t) => now - t < 6000);
    history.push(now);
    spamTracker.set(sender, history);

    if (history.length > 5) {
        await sock.sendMessage(m.key.remoteJid, {
            text: `🛑 @${sender.split('@')[0]}, evita hacer spam al bot. Respira, un comando a la vez; la constancia gana más que la prisa.`,
            mentions: [sender]
        });
        return { blocked: true };
    }

    // Bienvenida al usar el bot por primera vez
    fs.mkdirSync('./data', { recursive: true });
    const settings = fs.existsSync(settingsPath)
        ? JSON.parse(fs.readFileSync(settingsPath, 'utf8'))
        : { antilinkGroups: {}, welcomedUsers: {} };

    if (!settings.welcomedUsers[sender]) {
        settings.welcomedUsers[sender] = true;
        fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));

        const fecha = new Date().toLocaleDateString('es-EC');
        await sock.sendMessage(m.key.remoteJid, {
            text: `╭─「 *BIENVENID@ A ${config.botName.toUpperCase()}* 」\n│ 👋 Hola @${sender.split('@')[0]}\n│ 👑 *Creador:* ${config.creator}\n│ 📅 *Fecha:* ${fecha}\n│ 📜 *Reglas:* No spam, no enlaces prohibidos, respeta al grupo.\n│ ✨ *Motivación:* Usa el bot con calma; cada pequeño paso cuenta.\n╰────────────────────`,
            mentions: [sender]
        });
    }

    return { blocked: false };
}