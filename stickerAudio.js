import fs from 'fs';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
import { Sticker, StickerTypes } from 'wa-sticker-formatter';
import { config } from '../config.js';

export async function createStickerWithAudio(sock, m, quoted, reply) {
    const mediaMsg = m.message.videoMessage || quoted?.videoMessage || m.message.imageMessage || quoted?.imageMessage;
    if (!mediaMsg) return reply('❌ Responde a un vídeo o imagen para crear el sticker con audio.');

    const isVideo = Boolean(m.message.videoMessage || quoted?.videoMessage);
    const stream = await downloadContentFromMessage(mediaMsg, isVideo ? 'video' : 'image');

    let buffer = Buffer.from([]);
    for await (const chunk of stream) {
        buffer = Buffer.concat([buffer, chunk]);
    }

    const fecha = new Date().toLocaleDateString('es-EC');
    const sticker = new Sticker(buffer, {
        pack: `${config.botName} | 📅 ${fecha}`,
        author: `Creador: ${config.creator}`,
        type: isVideo ? StickerTypes.FULL : StickerTypes.CROPPED,
        quality: 65
    });

    await sock.sendMessage(m.key.remoteJid, { sticker: await sticker.toBuffer() }, { quoted: m });

    // Si el mensaje citado tiene audio, reenvía ese audio; si no, usa el SFX por defecto
    if (quoted?.audioMessage) {
        const audioStream = await downloadContentFromMessage(quoted.audioMessage, 'audio');
        let audioBuffer = Buffer.from([]);
        for await (const chunk of audioStream) {
            audioBuffer = Buffer.concat([audioBuffer, chunk]);
        }
        await sock.sendMessage(m.key.remoteJid, { audio: audioBuffer, mimetype: 'audio/mp4', ptt: true }, { quoted: m });
    } else if (fs.existsSync(config.media.stickerAudio)) {
        await sock.sendMessage(m.key.remoteJid, {
            audio: fs.readFileSync(config.media.stickerAudio),
            mimetype: 'audio/mp4',
            ptt: true
        }, { quoted: m });
    }
}