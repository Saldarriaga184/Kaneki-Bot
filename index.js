import {
    default as makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore
} from '@whiskeysockets/baileys';
import pino from 'pino';
import readline from 'readline';
import fs from 'fs';
import chalk from 'chalk';
import { config } from './config.js';
import { handleMessages } from './handler.js';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (text) => new Promise((resolve) => rl.question(text, resolve));

async function startKaneki() {
    const { state, saveCreds } = await useMultiFileAuthState('./session');
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
        version,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' }))
        },
        browser: ['Ubuntu', 'Chrome', '20.0.04']
    });

    // Vinculación por código de 8 dígitos (Ideal para Termux)
    if (!sock.authState.creds.registered) {
        console.clear();
        console.log(chalk.red.bold(`
╔════════════════════════════════╗
║      ${config.botName.toUpperCase()} BOT - TERMUX     ║
║  Creador: ${config.creator}       ║
╚════════════════════════════════╝
        `));
        const phoneNumber = await question(chalk.yellow('Ingresa tu número de WhatsApp con código de país (ej: 593987654321): '));
        const cleanNumber = phoneNumber.replace(/[^0-9]/g, '');
        setTimeout(async () => {
            const code = await sock.requestPairingCode(cleanNumber);
            console.log(chalk.green.bold(`\n[✔] TU CÓDIGO DE VINCULACIÓN ES: ${code}\n`));
        }, 3000);
    }

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log(chalk.red('Conexión cerrada. Reconectando...'), shouldReconnect);
            if (shouldReconnect) startKaneki();
        } else if (connection === 'open') {
            console.log(chalk.green.bold(`\n[✔] ${config.botName} conectado correctamente por ${config.creator}!\n`));
        }
    });

    // Eventos de Bienvenida y Despedida con Audio de Anime
    sock.ev.on('group-participants.update', async (anu) => {
        try {
            const metadata = await sock.groupMetadata(anu.id);
            for (const num of anu.participants) {
                const tag = `@${num.split('@')[0]}`;

                if (anu.action === 'add') {
                    const welcomeText = `╭─「 *BIENVENID@* 」\n│ 👋 Hola ${tag}\n│ 🩸 Bienvenid@ a *${metadata.subject}*\n│ 🤖 Bot: *${config.botName}*\n│ 👑 Creador: *${config.creator}*\n╰───────────────`;
                    await sock.sendMessage(anu.id, { text: welcomeText, mentions: [num] });

                    if (fs.existsSync(config.media.welcomeAudio)) {
                        await sock.sendMessage(anu.id, {
                            audio: fs.readFileSync(config.media.welcomeAudio),
                            mimetype: 'audio/mp4',
                            ptt: true
                        });
                    }
                } else if (anu.action === 'remove') {
                    const byeText = `╭─「 *DESPEDIDA* 」\n│ 🥀 Adiós ${tag}\n│ Esperamos no verte de nuevo... o tal vez sí.\n│ 👑 *${config.creator}*\n╰───────────────`;
                    await sock.sendMessage(anu.id, { text: byeText, mentions: [num] });

                    if (fs.existsSync(config.media.byeAudio)) {
                        await sock.sendMessage(anu.id, {
                            audio: fs.readFileSync(config.media.byeAudio),
                            mimetype: 'audio/mp4',
                            ptt: true
                        });
                    }
                }
            }
        } catch (err) {
            console.error('Error en bienvenida/despedida:', err);
        }
    });

    // Manejador de mensajes y comandos
    sock.ev.on('messages.upsert', async ({ messages }) => {
        const m = messages[0];
        if (!m.message || m.key.fromMe) return;
        await handleMessages(sock, m);
    });
}

startKaneki();