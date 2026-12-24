import { config } from '../config.js';

const OWNER_NUMBERS = ['+593968711217']; // Cambia por tu número sin '+' ni espacios

export function isOwner(jid) {
    const num = jid.split('@')[0].replace(/[^0-9]/g, '');
    return OWNER_NUMBERS.includes(num);
}

export async function ownerCommand(sock, m, command, text, reply) {
    const sender = m.key.participant || m.key.remoteJid;
    if (!isOwner(sender)) return reply(`⛔ Solo *${config.creator}* puede usar este comando.`);

    if (command === 'bc') {
        if (!text) return reply('Escribe el mensaje para difundir: `.bc Hola a todos`');
        const groups = Object.values(await sock.groupFetchAllParticipating());
        for (const g of groups) {
            await sock.sendMessage(g.id, {
                text: `📢 *ANUNCIO DE ${config.creator.toUpperCase()}*\n\n${text}`
            });
        }
        return reply(`✅ Difusión enviada a ${groups.length} grupos.`);
    }

    if (command === 'restart') {
        await reply(`♻️ Reiniciando *${config.botName}*...`);
        process.exit(0);
    }
}