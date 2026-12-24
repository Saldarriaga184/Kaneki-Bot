const riddles = [
    { q: 'Blanco por dentro, verde por fuera. Si quieres que te lo diga, espera.', a: 'La pera' },
    { q: 'Tengo agujas pero no sé coser, tengo números pero no sé leer.', a: 'El reloj' },
    { q: 'Mientras más grande es, menos se ve.', a: 'La oscuridad' },
    { q: '¿Qué sube pero nunca baja?', a: 'Tu edad' }
];

export async function sendRiddle(sock, m, reply) {
    const item = riddles[Math.floor(Math.random() * riddles.length)];
    await reply(`🧩 *ACERTIJO / ADIVINANZA*\n\n${item.q}\n\n||Respuesta: *${item.a}*||`);
}