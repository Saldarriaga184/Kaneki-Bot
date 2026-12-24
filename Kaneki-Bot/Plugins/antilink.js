import fs from 'fs';
import { config } from '../config.js';

const settingsPath = './data/settings.json';
const linkRegex = /(chat\.whatsapp\.com\/|whatsapp\.com\/channel\/|https?:\/\/(www\.)?(t\.me|telegram\.me|tiktok\.com|instagram\.com|facebook\.com|fb\.watch|youtube\.com|youtu\.be)\/)/i;

function loadSettings() {
    fs.mkdirSync('./data', { recursive: true });
    if (!fs.existsSync(settingsPath)) {
        fs.writeFileSync(settingsPath, JSON.stringify({ antilinkGroups: {}, welcomedUsers: {} }, null, 2));
    }
    return JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
}

function saveSettings(data) {
    fs.writeFileSync(settingsPath, JSON.stringify(data, null, 2));
}

export async function runAntilink(sock, m, body) {
    const from = m.key.remoteJid;
    if (!from.endsWith('@g.us') || m.key.fromMe) return false;

    const settings = loadSettings();
    const isEnabled = settings.antilinkGroups[from] ?? true; // Activado por defecto
    if (!isEnabled || !linkRegex.test(body)) return false;

    try {
        const metadata = await sock.groupMetadata(from);
        const sender = m.key.participant || from;
        const participant = metadata.participants.find((p) => p.id === sender);
        const isAdmin = participant?.admin === 'admin' || participant?.admin === 'superadmin';
        if (isAdmin) return false;

        await sock.sendMessage(from, { delete: m.key });
        await sock.sendMessage(from, {
            text: `🚫 *ANTILINK ${config.botName.toUpperCase()}*\n@${sender.split('@')[0]}, los enlaces no están permitidos aquí.\n👑 *${config.creator}*`,
            mentions: [sender]
        });
        return true;
    } catch (err) {
        console.error('Error en antilink:', err);
        return false;
    }
}

export async function antilinkCommand(sock, m, args, reply) {
    const from = m.key.remoteJid;
    if (!from.endsWith('@g.us')) return reply('❌ Este comando solo funciona en grupos.');

    const action = (args[0] || '').toLowerCase();
    const settings = loadSettings();

    if (action === 'on' || action === 'activar') {
        settings.antilinkGroups[from] = true;
        saveSettings(settings);
        return reply(`✅ Antilink activado en este grupo por *${config.creator}*.`);
    }
    if (action === 'off' || action === 'desactivar') {
        settings.antilinkGroups[from] = false;
        saveSettings(settings);
        return reply(`⚠️ Antilink desactivado en este grupo.`);
    }
    return reply('Usa: `.antilink on` o `.antilink off`');
}