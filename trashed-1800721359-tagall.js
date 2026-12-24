
import { config } from '../config.js';

export async function mentionAll(sock, m, text, reply) {
    const from = m.key.remoteJid;
    if (!from.endsWith('@g.us')) {
        return reply('❌ Este comando solo funciona en grupos.');
    }

    const metadata = await sock.groupMetadata(from);
    const participants = metadata.participants || [];
    const mentions = participants.map((p) => p.id);

    const fecha = new Date().toLocaleDateString('es-EC', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });

    const motivo = text?.trim() || '¡Atención a todos!';
    const lista = participants
        .map((p, i) => `${i + 1}. @${p.id.split('@')[0]}`)
        .join('\n');

    const mensaje = [
        `╭──「 *AVISO GENERAL - ${config.botName.toUpperCase()}* 」`,
        `│ 📢 *Mensaje:* ${motivo}`,
        `│ 👥 *Total:* ${participants.length}`,
        `│ 👑 *Creador:* ${config.creator}`,
        `│ 📅 *Fecha:* ${fecha}`,
        `╰──────────────`,
        ``,
        lista
    ].join('\n');

    await sock.sendMessage(
        from,
        {
            text: mensaje,
            mentions
        },
        { quoted: m }
    );
}