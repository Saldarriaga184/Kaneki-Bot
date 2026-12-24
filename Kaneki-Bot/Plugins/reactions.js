const interestingKeywords = [
    { words: ['amor', 'te amo', 'corazon', '❤️', 'romantica', 'yami'], emoji: '❤️' },
    { words: ['jaja', 'jajaja', 'risa', 'chiste', 'xd', '😂'], emoji: '😂' },
    { words: ['anime', 'kaneki', 'tokyo ghoul', 'otaku', '🩸'], emoji: '🩸' },
    { words: ['epico', 'increible', 'crack', 'god', '🔥'], emoji: '🔥' },
    { words: ['triste', 'llorar', 'adios', '💔'], emoji: '🥀' }
];

export async function reactInterestingMessage(sock, m, body) {
    if (!body || m.key.fromMe) return;
    const lower = body.toLowerCase();

    for (const rule of interestingKeywords) {
        if (rule.words.some((w) => lower.includes(w))) {
            await sock.sendMessage(m.key.remoteJid, {
                react: { text: rule.emoji, key: m.key }
            });
            break;
        }
    }
}