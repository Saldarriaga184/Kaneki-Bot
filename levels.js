import fs from 'fs';
import { config } from '../config.js';

const levelsPath = './data/levels.json';

function loadLevels() {
    fs.mkdirSync('./data', { recursive: true });
    if (!fs.existsSync(levelsPath)) fs.writeFileSync(levelsPath, '{}');
    return JSON.parse(fs.readFileSync(levelsPath, 'utf8'));
}

function saveLevels(data) {
    fs.writeFileSync(levelsPath, JSON.stringify(data, null, 2));
}

export async function addXpAndCheckLevel(sock, m) {
    if (m.key.fromMe) return;
    const sender = m.key.participant || m.key.remoteJid;
    const levels = loadLevels();

    if (!levels[sender]) levels[sender] = { xp: 0, level: 1 };
    levels[sender].xp += 15;

    const neededXp = levels[sender].level * 100;
    if (levels[sender].xp >= neededXp) {
        levels[sender].level += 1;
        levels[sender].xp = 0;
        saveLevels(levels);

        const ranking = Object.entries(levels).sort((a, b) => b[1].level - a[1].level || b[1].xp - a[1].xp);
        const isTop1 = ranking[0]?.[0] === sender;

        await sock.sendMessage(m.key.remoteJid, {
            text: `🎉 *¡SUBISTE DE NIVEL!*\n👤 @${sender.split('@')[0]}\n📈 Nivel actual: *${levels[sender].level}*\n${isTop1 ? `👑 *¡AHORA ERES EL TOP #1 DE ${config.botName.toUpperCase()}!*` : ''}`,
            mentions: [sender]
        });
    } else {
        saveLevels(levels);
    }
}

export async function sendTopLevels(sock, m, reply) {
    const levels = loadLevels();
    const ranking = Object.entries(levels)
        .sort((a, b) => b[1].level - a[1].level || b[1].xp - a[1].xp)
        .slice(0, 10);

    if (!ranking.length) return reply('Aún no hay usuarios con nivel registrado.');

    const list = ranking
        .map(([jid, data], i) => `${i + 1}. @${jid.split('@')[0]} — Nivel *${data.level}* (${data.xp} XP)`)
        .join('\n');

    await sock.sendMessage(m.key.remoteJid, {
        text: `🏆 *TOP NIVELES - ${config.botName.toUpperCase()}*\n\n${list}`,
        mentions: ranking.map(([jid]) => jid)
    });
}