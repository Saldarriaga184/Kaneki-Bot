// Kaneki-Bot/handler.js
import fs from 'fs';
import axios from 'axios';
import yts from 'yt-search';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
import { Sticker, StickerTypes } from 'wa-sticker-formatter';
import { config } from './config.js';
import { sendKanekiMenu } from './plugins/menu.js';
import { runAntilink, antilinkCommand } from './plugins/antilink.js';
import { reactInterestingMessage } from './plugins/reactions.js';
import { startSubbot } from './plugins/subbot.js';
import { createStickerWithAudio } from './plugins/stickerAudio.js';
import { sendMotivation } from './plugins/motivacion.js';
import { ownerCommand } from './plugins/owner.js';
import { sendJoke } from './plugins/chistes.js';
import { sendRiddle } from './plugins/acertijos.js';
import { addXpAndCheckLevel, sendTopLevels } from './plugins/levels.js';
import { checkBotOnboardingAndSpam } from './plugins/onboarding.js';
import { mentionAll } from './plugins/tagall.js';

async function downloadMedia(message, type) {
    const stream = await downloadContentFromMessage(message, type);
    let buffer = Buffer.from([]);
    for await (const chunk of stream) {
        buffer = Buffer.concat([buffer, chunk]);
    }
    return buffer;
}

function getBody(message) {
    return (
        message.conversation ||
        message.extendedTextMessage?.text ||
        message.imageMessage?.caption ||
        message.videoMessage?.caption ||
        ''
    );
}

async function handleYoutube(sock, m, command, text, prefix, reply) {
    if (!text) return reply(`❌ Ejemplo: *${prefix}${command} Si Supieras*`);
    await reply('⏳ Buscando en YouTube...');

    const search = await yts(text);
    const video = search.videos?.[0];
    if (!video) return reply('❌ Sin resultados.');

    const format = command === 'ytmp3' ? 'mp3' : 'mp4';
    const apiUrl = `https://api.vreden.web.id/api/yt${format}?url=${encodeURIComponent(video.url)}`;
    const { data } = await axios.get(apiUrl);
    const downloadUrl = data?.result?.download?.url;
    if (!downloadUrl) return reply('❌ No se pudo generar el enlace de descarga.');

    if (format === 'mp3') {
        await sock.sendMessage(
            m.key.remoteJid,
            { audio: { url: downloadUrl }, mimetype: 'audio/mpeg', fileName: `${video.title}.mp3` },
            { quoted: m }
        );
    } else {
        await sock.sendMessage(
            m.key.remoteJid,
            { video: { url: downloadUrl }, caption: `🎬 *${video.title}*\n👑 ${config.creator}` },
            { quoted: m }
        );
    }
}

const commands = {
    async menu({ prefix, fechaActual, reply }) {
        const textMenu = [
            `╭──「 *${config.botName.toUpperCase()} BOT* 」`,
            `│ 👑 *Creador:* ${config.creator}`,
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
            `╭──「 *STICKERS, GRUPOS & EXTRAS* 」`,
            `│ 🖼️ ${prefix}s (imagen/video)`,
            `│ 🎞️ ${prefix}svideo (video + audio)`,
            `│ 📢 ${prefix}tagall <mensaje>`,
            `│ 🤫 ${prefix}hidetag <mensaje>`,
            `│ 🤖 ${prefix}subbot`,
            `│ ✨ ${prefix}motivacion`,
            `│ 😂 ${prefix}chiste`,
            `│ 🧩 ${prefix}acertijo`,
            `│ 🏆 ${prefix}top`,
            `│ 🛡️ ${prefix}antilink <on/off>`,
            `╰──────────────`,
            `╭──「 *OWNER* 」`,
            `│ 📢 ${prefix}bc <texto>`,
            `│ ♻️ ${prefix}restart`,
            `╰──────────────`
        ].join('\n');
        await reply(textMenu);
    },

    async help(ctx) {
        await commands.menu(ctx);
    },

    async tagall({ sock, m, text, reply }) {
        await mentionAll(sock, m, text, reply, { silent: false, adminOnly: false });
    },

    async todos(ctx) {
        await commands.tagall(ctx);
    },

    async hidetag({ sock, m, text, reply }) {
        await mentionAll(sock, m, text, reply, { silent: true, adminOnly: false });
    },

    async s({ sock, m, quoted, prefix, fechaActual, reply }) {
        const isImage = m.message.imageMessage || quoted?.imageMessage;
        const isVideo = m.message.videoMessage || quoted?.videoMessage;
        if (!isImage && !isVideo) {
            return reply(`❌ Responde a una imagen o video con *${prefix}s*`);
        }

        await reply('⏳ Creando sticker...');
        const mediaMsg = isImage
            ? m.message.imageMessage || quoted.imageMessage
            : m.message.videoMessage || quoted.videoMessage;
        const buffer = await downloadMedia(mediaMsg, isImage ? 'image' : 'video');

        const sticker = new Sticker(buffer, {
            pack: `${config.packName} | 📅 ${fechaActual}`,
            author: `Creador: ${config.creator}`,
            type: StickerTypes.FULL,
            quality: 70
        });

        await sock.sendMessage(m.key.remoteJid, { sticker: await sticker.toBuffer() }, { quoted: m });

        if (fs.existsSync(config.media.stickerAudio)) {
            await sock.sendMessage(
                m.key.remoteJid,
                { audio: fs.readFileSync(config.media.stickerAudio), mimetype: 'audio/mp4', ptt: true },
                { quoted: m }
            );
        }
    },

    async sticker(ctx) {
        await commands.s(ctx);
    },

    async svideo({ sock, m, quoted, reply }) {
        await createStickerWithAudio(sock, m, quoted, reply);
    },
async menu({ sock, m, prefix, fechaActual, reply }) {
        await sendKanekiMenu(sock, m, prefix, fechaActual, reply);
    },
    async subbot({ sock, m, reply }) {
        await startSubbot(sock, m, reply);
    },

    async motivacion({ sock, m, reply }) {
        await sendMotivation(sock, m, reply);
    },

    async chiste({ sock, m, reply }) {
        await sendJoke(sock, m, reply);
    },

    async acertijo({ sock, m, reply }) {
        await sendRiddle(sock, m, reply);
    },

    async top({ sock, m, reply }) {
        await sendTopLevels(sock, m, reply);
    },

    async antilink({ sock, m, args, reply }) {
        await antilinkCommand(sock, m, args, reply);
    },

    async bc({ sock, m, command, text, reply }) {
        await ownerCommand(sock, m, command, text, reply);
    },

    async restart({ sock, m, command, text, reply }) {
        await ownerCommand(sock, m, command, text, reply);
    },

    async ytmp3({ sock, m, command, text, prefix, reply }) {
        await handleYoutube(sock, m, command, text, prefix, reply);
    },

    async ytmp4({ sock, m, command, text, prefix, reply }) {
        await handleYoutube(sock, m, command, text, prefix, reply);
    },

    async tiktok({ sock, m, text, prefix, reply }) {
        if (!text) return reply(`❌ Ejemplo: *${prefix}tiktok https://vm.tiktok.com/...*`);
        await reply('⏳ Descargando TikTok...');
        const { data } = await axios.get(`https://www.tikwm.com/api/?url=${encodeURIComponent(text)}`);
        const url = data?.data?.play;
        if (!url) return reply('❌ No se pudo obtener el video de TikTok.');

        await sock.sendMessage(
            m.key.remoteJid,
            { video: { url }, caption: `🎶 *${data?.data?.title || 'TikTok'}*\n👑 ${config.creator}` },
            { quoted: m }
        );
    },

    async ig({ sock, m, text, prefix, reply }) {
        if (!text) return reply(`❌ Ejemplo: *${prefix}ig https://www.instagram.com/...*`);
        await reply('⏳ Descargando Instagram...');
        const { data } = await axios.get(`https://api.vreden.web.id/api/igdownload?url=${encodeURIComponent(text)}`);
        const url = data?.result?.response?.data?.[0]?.url;
        if (!url) return reply('❌ No se pudo obtener el contenido de Instagram.');

        await sock.sendMessage(
            m.key.remoteJid,
            { video: { url }, caption: `📸 *${config.botName}* | 👑 ${config.creator}` },
            { quoted: m }
        );
    },

    async fb({ sock, m, text, prefix, reply }) {
        if (!text) return reply(`❌ Ejemplo: *${prefix}fb https://www.facebook.com/...*`);
        await reply('⏳ Descargando Facebook...');
        const { data } = await axios.get(`https://api.vreden.web.id/api/fbdl?url=${encodeURIComponent(text)}`);
        const url = data?.result?.data?.hd || data?.result?.data?.sd;
        if (!url) return reply('❌ No se pudo obtener el video de Facebook.');

        await sock.sendMessage(
            m.key.remoteJid,
            { video: { url }, caption: `📘 *${config.botName}* | 👑 ${config.creator}` },
            { quoted: m }
        );
    }
};

commands.tt = commands.tiktok;
commands.instagram = commands.ig;
commands.facebook = commands.fb;

export async function handleMessages(sock, m) {
    try {
        const from = m.key.remoteJid;
        const body = getBody(m);
        if (!body) return;

        if (await runAntilink(sock, m, body)) return;
        await reactInterestingMessage(sock, m, body);

        const prefix = config.prefix.find((p) => body.startsWith(p));
        if (!prefix) return;

        const spamCheck = await checkBotOnboardingAndSpam(sock, m);
        if (spamCheck.blocked) return;

        await addXpAndCheckLevel(sock, m);

        const args = body.slice(prefix.length).trim().split(/\s+/);
        const command = (args.shift() || '').toLowerCase();
        const handlerFn = commands[command];
        if (!handlerFn) return;

        const text = args.join(' ');
        const quoted = m.message.extendedTextMessage?.contextInfo?.quotedMessage;
        const fechaActual = new Date().toLocaleDateString('es-EC', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
        const reply = (msg) => sock.sendMessage(from, { text: msg }, { quoted: m });

        await handlerFn({ sock, m, from, body, args, command, text, quoted, prefix, fechaActual, reply });
    } catch (err) {
        console.error('Error en handler.js:', err);
    }
}