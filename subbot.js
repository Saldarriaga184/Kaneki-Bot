import makeWASocket, {
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion
} from '@whiskeysockets/baileys';
import pino from 'pino';
import fs from 'fs';
import { config } from '../config.js';
import { handleMessages } from '../handler.js';

const activeSubbots = new Map();

export async function startSubbot(sock, m, reply) {
    const sender = m.key.participant || m.key.remoteJid;
    const number = sender.split('@')[0];
    const authDir = `./data/subbots/${number}`;

    if (activeSubbots.has(number)) {
        return reply(`⚡ Ya tienes una sesión de Sub-bot activa en *${config.botName}*.`);
    }

    fs.mkdirSync(authDir, { recursive: true });
    await reply(`🤖 Iniciando tu *Sub-bot de ${config.botName}*...\nEspera unos segundos para generar tu código de vinculación.`);

    const { state, saveCreds } = await useMultiFileAuthState(authDir);
    const { version } = await fetchLatestBaileysVersion();

    const subSock = makeWASocket({
        version,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        auth: state,
        browser: ['Kaneki-Subbot', 'Chrome', '20.0.04']
    });

    activeSubbots.set(number, subSock);
    subSock.ev.on('creds.update', saveCreds);

    if (!subSock.authState.creds.registered) {
        setTimeout(async () => {
            try {
                const code = await subSock.requestPairingCode(number);
                await sock.sendMessage(m.key.remoteJid, {
                    text: `🔑 *CÓDIGO SUB-BOT ${config.botName.toUpperCase()}*\n\nCódigo: *${code}*\nVincula en: *Dispositivos vinculados > Vincular con número de teléfono*.\n👑 Creador: *${config.creator}*`
                }, { quoted: m });
            } catch (err) {
                console.error('Error pairing subbot:', err);
            }
        }, 3000);
    }

    subSock.ev.on('connection.update', (update) => {
        if (update.connection === 'close') {
            const shouldReconnect = update.lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            if (!shouldReconnect) {
                activeSubbots.delete(number);
                fs.rmSync(authDir, { recursive: true, force: true });
            }
        } else if (update.connection === 'open') {
            sock.sendMessage(m.key.remoteJid, { text: `✅ ¡Tu Sub-bot *${config.botName}* ya está en línea!` });
        }
    });

    subSock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;
        await handleMessages(subSock, msg);
    });
}