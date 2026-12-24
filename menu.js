// Kaneki-Bot/plugins/menu.js
import fs from 'fs';
import path from 'path';
import { config } from '../config.js';

const DEFAULT_MENU_IMAGE = './media/menu_kaneki.jpg';

function getFormattedDate() {
    return new Date().toLocaleDateString('es-EC', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

function resolveMenuImagePath() {
    const candidates = [
        config?.media?.menuImage,
        DEFAULT_MENU_IMAGE,
        './media/menu.jpg',
        './media/kaneki.jpg'
    ].filter(Boolean);

    for (const candidate of candidates) {
        const resolved = path.resolve(candidate);
        if (fs.existsSync(resolved)) {
            return resolved;
        }
    }
    return null;
}

export function buildKanekiMenuCaption(prefix = '.', fechaActual = getFormattedDate()) {
    const botName = config?.botName || 'Kaneki';
    const creator = config?.creator || 'D.E.S.N-OFC17';
    const upperBot = botName.toUpperCase();

    return [
        `Hola, soy *${botName}-Bot* y mi creador es *${creator}*.`,
        ``,
        `╭──「 *${upperBot} BOT* 」`,
        `│ 👑 *Creador:* ${creator}`,
        `│ 📅 *Fecha:* ${fechaActual}`,
        `│ ⚡ *Prefijo:* ${prefix}`,
        `╰──────────────`,
        `╭──「 *DESCARGAS* 」`,
        `│ 🎵 ${prefix}ytmp3 <nombre/link>`,
        `│ 🎬 ${prefix}ytmp4 <nombre/link>`,
        `│ 🎶 ${prefix}tiktok <link>`,
        `│ 📸 ${prefix}ig <link>`,
        `│ 📘 ${prefix}fb <link>`,
        `╰──────────────`,
        `╭──「 *STICKERS & MULTIMEDIA* 」`,
        `│ 🖼️ ${prefix}s (imagen/video + sonido)`,
        `│ 🎞️ ${prefix}svideo (video + audio)`,
        `╰──────────────`,
        `╭──「 *GRUPOS & DIVERSIÓN* 」`,
        `│ 📢 ${prefix}tagall <mensaje>`,
        `│ 👥 ${prefix}todos <mensaje>`,
        `│ 🤫 ${prefix}hidetag <mensaje>`,
        `│ 🛡️ ${prefix}antilink <on/off>`,
        `│ 🏆 ${prefix}top`,
        `│ ✨ ${prefix}motivacion`,
        `│ 😂 ${prefix}chiste`,
        `│ 🧩 ${prefix}acertijo`,
        `╰──────────────`,
        `╭──「 *SUB-BOT & OWNER* 」`,
        `│ 🤖 ${prefix}subbot`,
        `│ 📢 ${prefix}bc <texto>`,
        `│ ♻️ ${prefix}restart`,
        `╰──────────────`
    ].join('\n');
}

export async function sendKanekiMenu(sock, m, prefix = '.', fechaActual = getFormattedDate(), reply = null) {
    const jid = m?.key?.remoteJid;
    if (!jid) return;

    const caption = buildKanekiMenuCaption(prefix, fechaActual);
    const imagePath = resolveMenuImagePath();

    try {
        if (imagePath) {
            await sock.sendMessage(
                jid,
                {
                    image: fs.readFileSync(imagePath),
                    caption
                },
                { quoted: m }
            );
            return;
        }
    } catch (err) {
        console.error('Error enviando imagen del menú en Kaneki-Bot:', err);
    }

    if (typeof reply === 'function') {
        await reply(caption);
    } else {
        await sock.sendMessage(jid, { text: caption }, { quoted: m });
    }
}

export default sendKanekiMenu;