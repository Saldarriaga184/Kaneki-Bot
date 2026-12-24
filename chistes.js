const jokes = [
    '— ¿Qué le dice un jaguar a otro jaguar? — *Jaguar you?*',
    '— Mamá, en el colegio me dicen distraído. — *Juanito, tú vives en la casa de al lado.*',
    '— ¿Cuál es el colmo de un programador? — *No tener memoria ni para recordar su contraseña.*',
    '— Doctor, siento que nadie me hace caso. — *¡Siguiente!*'
];

export async function sendJoke(sock, m, reply) {
    const joke = jokes[Math.floor(Math.random() * jokes.length)];
    await reply(`😂 *CHISTE DEL DÍA*\n\n${joke}`);
}