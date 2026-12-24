import axios from 'axios';
import { config } from '../config.js';

const phrases = [
    'No te rindas: cada caída te enseña a levantarte más fuerte.',
    'La disciplina vence a la motivación cuando el día se pone pesado.',
    'Construye en silencio; que tus resultados hablen por ti.',
    'Hoy es un buen día para avanzar un paso más hacia tu meta.',
    'El cansancio es temporal, el orgullo de haberlo logrado dura para siempre.'
];

export async function sendMotivation(sock, m, reply) {
    const phrase = phrases[Math.floor(Math.random() * phrases.length)];
    const seed = Math.floor(Math.random() * 10000);
    const imageUrl = `https://picsum.photos/seed/kaneki-${seed}/1080/1080`;

    try {
        const res = await axios.get(imageUrl, { responseType: 'arraybuffer' });
        await sock.sendMessage(m.key.remoteJid, {
            image: Buffer.from(res.data),
            caption: `✨ *MENSAJE MOTIVADOR*\n\n"${phrase}"\n\n🤖 *${config.botName}* | 👑 ${config.creator}`
        }, { quoted: m });
    } catch {
        reply(`✨ *MENSAJE MOTIVADOR*\n\n"${phrase}"\n\n👑 ${config.creator}`);
    }
}