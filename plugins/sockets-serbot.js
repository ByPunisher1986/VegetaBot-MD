import {
  useMultiFileAuthState,
  DisconnectReason,
  makeCacheableSignalKeyStore,
  fetchLatestWaWebVersion,
  fetchLatestBaileysVersion,
  Browsers
} from '@whiskeysockets/baileys'
import qrcode from 'qrcode'
import NodeCache from 'node-cache'
import fs from 'fs'
import path from 'path'
import pino from 'pino'
import chalk from 'chalk'
import { makeWASocket } from '../lib/simple.js'

const rtx = `╰• •───• \`New : Server\` •───• •╯\n- *_Vincula tu celular, pc o laptop fácil y seguro._*\n\n*NOTA:*\n> Entra en WhatsApp y ve en *Dispositivos vinculados*, después presiona en *Vincular un dispositivo* y escanea el código QR.\n\n📅 *Expiración:* 45 segundos.`
const rtx2 = `╰• •───• \`New : Server\` •───• •╯\n- *_Vincula tu celular, pc o laptop fácil y seguro._*\n\n*NOTA:*\n> Al recibir este mensaje, espera a que te llegue un código de *8 dígitos*. Cópialo e ingrésalo en WhatsApp > Dispositivos vinculados > Vincular con número de teléfono.\n\n📅 *Expiración:* 45 segundos.`

if (!Array.isArray(global.conns)) global.conns = []

function isSubBotConnected(jid) {
  const num = String(jid || '').split('@')[0]
  return global.conns.some((sock) => sock?.user?.jid && sock.user.jid.split('@')[0] === num)
}

async function resolveSubBotWaVersion() {
  try {
    const res = await fetchLatestWaWebVersion({})
    if (Array.isArray(res?.version) && res.version.length === 3) return res.version
  } catch {}
  try {
    const res = await fetchLatestBaileysVersion()
    if (Array.isArray(res?.version) && res.version.length === 3) return res.version
  } catch {}
  return [2, 3000, 1058448691]
}

const handler = async (m, { conn, args, usedPrefix, command }) => {
  const botSettings = globalThis.db?.data?.settings?.[conn.user?.jid] || {}
  if (!botSettings.jadibotmd && !botSettings.fJadi) {
    return m.reply(`📍  El comando no está disponible por el momento.\n- Vuelve pronto mientras se habilitan los servidores.`)
  }
  const userDb = global.db.data.users[m.sender]
  const lastSubs = userDb?.Subs || 0
  const time = lastSubs + 120000
  if (Date.now() - lastSubs < 120000) {
    return conn.reply(m.chat, `📍  Debe de esperar ${msToTime(time - Date.now())} para volver a usar el comando.`, m)
  }
  const socklimit = global.conns.filter((sock) => sock?.user).length
  if (socklimit >= 15) {
    return conn.reply(m.chat, '📍  No hay servidores activos por el momento.\n- Los servidores están llenos.', m)
  }

  const mentionedJid = await m.mentionedJid
  const senderAlt = m.key?.participantAlt || m.key?.remoteJidAlt
  const who = mentionedJid?.[0] || (m.fromMe ? conn.user.jid : (senderAlt || m.sender))
  const id = String(who).split('@')[0].replace(/[^0-9]/g, '')
  if (!id) {
    return conn.reply(m.chat, '📍  No se pudo determinar tu número de teléfono para crear la sesión.', m)
  }

  const alanJsPath = path.join(`./${global.jadi || 'Sessions/SubBot'}/`, id)
  fs.mkdirSync(alanJsPath, { recursive: true })

  alanJsWa({
    alanJsPath,
    m,
    conn,
    args: Array.isArray(args) ? [...args] : [],
    usedPrefix,
    command,
    fromCommand: true
  })

  if (userDb) userDb.Subs = Date.now()
}

handler.help = ['newbot', 'newserver']
handler.tags = ['vinculacion']
handler.command = ['newbot', 'newserver']
export default handler

export async function alanJsWa(options) {
  let { alanJsPath, m, conn, args, usedPrefix, command } = options
  args = Array.isArray(args) ? [...args] : []

  if (command === 'newserver') {
    command = 'newbot'
    args.unshift('digito')
  }

  const mcode =
    (args[0] && /(--vs|digito)/.test(args[0].trim())) ||
    (args[1] && /(--vs|digito)/.test(args[1].trim()))
      ? true
      : false

  if (mcode) {
    args[0] = (args[0] || '').replace(/^--vs$|^digito$/, '').trim()
    if (args[1]) args[1] = args[1].replace(/^--vs$|^digito$/, '').trim()
    if (args[0] === '') args[0] = undefined
  }

  fs.mkdirSync(alanJsPath, { recursive: true })
  const pathCreds = path.join(alanJsPath, 'creds.json')
  if (args[0]) {
    try {
      const parsed = JSON.parse(Buffer.from(args[0], 'base64').toString('utf-8'))
      if (!parsed || typeof parsed !== 'object' || !parsed.noiseKey) {
        throw new Error('Credenciales inválidas')
      }
      fs.writeFileSync(pathCreds, JSON.stringify(parsed, null, '\t'))
    } catch {
      if (m?.chat && conn) {
        conn.reply(m.chat, `📍  Debe de ingresar el comando más el código o simplemente ingresarlo.\n\n• Por ejemplo:\n*${usedPrefix || '#'}newbot* = (normal qr)\n*${usedPrefix || '#'}newbot* digito = (por código)`, m)
      }
      return
    }
  }

  const version = await resolveSubBotWaVersion()
  const msgRetryCounterCache = new NodeCache({ stdTTL: 0, checkperiod: 0 })
  let { state, saveCreds } = await useMultiFileAuthState(alanJsPath)

  const buildSubBotOptions = (authState) => ({
    logger: pino({ level: process.env.LOG_LEVEL || 'error' }),
    auth: {
      creds: authState.creds,
      keys: makeCacheableSignalKeyStore(authState.keys, pino({ level: 'error' }))
    },
    msgRetryCounterCache,
    browser: Browsers.ubuntu('Chrome'),
    version,
    markOnlineOnConnect: false,
    generateHighQualityLinkPreview: true,
    syncFullHistory: false,
    defaultQueryTimeoutMs: 25000,
    cachedGroupMetadata: async (jid) => sock?.chats?.[jid]?.metadata || undefined
  })

  let sock = makeWASocket(buildSubBotOptions(state))
  sock.isInit = false
  let isInit = true
  let pairingRequested = false
  let reconnectCount = 0
  let closedPermanently = false
  let txtCode, codeBot, txtQR

  const cleanupSocket = (removeDir = false) => {
    closedPermanently = true
    clearTimeout(initTimeout)
    try { sock.ws?.close() } catch {}
    sock.ev.removeAllListeners()
    const i = global.conns.indexOf(sock)
    if (i >= 0) global.conns.splice(i, 1)
    if (removeDir) {
      try { fs.rmSync(alanJsPath, { recursive: true, force: true }) } catch {}
    }
  }

  const initTimeout = setTimeout(() => {
    if (!sock.user && !closedPermanently) {
      cleanupSocket(true)
      console.log(`[AUTO-LIMPIEZA] Sesión sub-bot ${path.basename(alanJsPath)} eliminada por tiempo agotado.`)
    }
  }, 60000)

  async function connectionUpdate(update) {
    const { connection, lastDisconnect, isNewLogin, qr } = update
    if (isNewLogin) sock.isInit = false

    if (qr && !mcode) {
      if (!m?.chat || !conn) return
      txtQR = await conn.sendMessage(m.chat, { image: await qrcode.toBuffer(qr, { scale: 8 }), caption: rtx.trim() }, { quoted: m })
      if (txtQR?.key) {
        setTimeout(() => { conn.sendMessage(m.chat, { delete: txtQR.key }).catch(() => {}) }, 35000)
      }
      return
    }

    if (qr && mcode && !pairingRequested && !sock.authState?.creds?.registered) {
      if (!m?.chat || !conn) return
      pairingRequested = true
      try {
        const phoneDigits = path.basename(alanJsPath).replace(/[^0-9]/g, '')
        let secret = await sock.requestPairingCode(phoneDigits)
        secret = secret?.match(/.{1,4}/g)?.join('-') || secret
        txtCode = await conn.sendMessage(m.chat, { image: { url: 'https://files.catbox.moe/adn3jv.jpg' }, caption: rtx2 }, { quoted: m }).catch(() => conn.reply(m.chat, rtx2, m))
        codeBot = await m.reply(secret)
        if (txtCode?.key) setTimeout(() => { conn.sendMessage(m.chat, { delete: txtCode.key }).catch(() => {}) }, 40000)
        if (codeBot?.key) setTimeout(() => { conn.sendMessage(m.chat, { delete: codeBot.key }).catch(() => {}) }, 40000)
      } catch (err) {
        pairingRequested = false
        console.error(`[SUB-BOT] Error solicitando código para +${path.basename(alanJsPath)}:`, err?.message || err)
      }
      return
    }

    const reason = lastDisconnect?.error?.output?.statusCode || lastDisconnect?.error?.output?.payload?.statusCode

    if (connection === 'close') {
      if (closedPermanently) return
      const label = path.basename(alanJsPath)

      if (reason === DisconnectReason.loggedOut || reason === 401 || reason === 405 || reason === 403) {
        console.log(chalk.bold.magentaBright(`[SUB-BOT] Sesión (+${label}) cerrada permanentemente (${reason}). Limpiando credenciales.`))
        if (options.fromCommand && m?.chat && conn) {
          await conn.sendMessage(m.chat, { text: `Se cerró la sesión del sub-bot (+${label}, código ${reason}).` }, { quoted: m }).catch(() => {})
        }
        cleanupSocket(true)
        return
      }

      if (reason === DisconnectReason.connectionReplaced || reason === 440) {
        console.log(chalk.bold.magentaBright(`[SUB-BOT] Sesión (+${label}) reemplazada por otra instancia activa (440).`))
        cleanupSocket(false)
        return
      }

      if (reconnectCount >= 5) {
        console.log(chalk.bold.yellow(`[SUB-BOT] Máximo de reintentos alcanzado para +${label}.`))
        cleanupSocket(false)
        return
      }

      reconnectCount++
      const backoffMs = Math.min(20000, 2000 * reconnectCount)
      console.log(chalk.bold.magentaBright(`[SUB-BOT] Reconectando (+${label}) por código ${reason || 'desconocido'} en ${backoffMs / 1000}s...`))
      setTimeout(() => {
        if (!closedPermanently) creloadHandler(true).catch(console.error)
      }, backoffMs)
    }

    if (global.db.data == null) await global.loadDatabase()

    if (connection === 'open') {
      clearTimeout(initTimeout)
      reconnectCount = 0
      pairingRequested = false
      if (sock.user?.id) sock.user.jid = sock.decodeJid(sock.user.id)
      if (!global.db.data?.users) await global.loadDatabase()
      await joinChannels(sock)
      const userName = sock.authState?.creds?.me?.name || sock.user?.name || 'Anónimo'
      console.log(chalk.bold.cyanBright(`\n❒⸺⸺⸺⸺【• SUB-BOT •】⸺⸺⸺⸺❒\n│\n│ ❍ ${userName} (+${path.basename(alanJsPath)}) conectado exitosamente.\n│\n❒⸺⸺⸺【• CONECTADO •】⸺⸺⸺❒`))
      sock.isInit = true
      if (!global.conns.includes(sock)) global.conns.push(sock)
      if (m?.chat && conn) {
        await conn.sendMessage(
          m.chat,
          {
            text: isSubBotConnected(m.sender)
              ? `@${m.sender.split('@')[0]} ahora eres un usuario sub-bot...`
              : `[@${m.sender.split('@')[0]}] esperando mensajes entrantes...`,
            mentions: [m.sender]
          },
          { quoted: m }
        ).catch(() => {})
      }
    }
  }

  let handlerModule = await import('../handler.js')
  const creloadHandler = async function (restatConn) {
    try {
      const Handler = await import(`../handler.js?update=${Date.now()}`).catch(console.error)
      if (Object.keys(Handler || {}).length) handlerModule = Handler
    } catch (e) {
      console.error('Nuevo error: ', e)
    }
    if (restatConn) {
      const oldChats = sock.chats
      const oldIdx = global.conns.indexOf(sock)
      if (oldIdx >= 0) global.conns.splice(oldIdx, 1)
      try { sock.ws?.close() } catch {}
      sock.ev.removeAllListeners()
      const auth = await useMultiFileAuthState(alanJsPath)
      state = auth.state
      saveCreds = auth.saveCreds
      sock = makeWASocket(buildSubBotOptions(state), { chats: oldChats })
      isInit = true
    }
    if (!isInit) {
      sock.ev.off('messages.upsert', sock.handler)
      sock.ev.off('connection.update', sock.connectionUpdate)
      sock.ev.off('creds.update', sock.credsUpdate)
    }
    sock.handler = handlerModule.handler.bind(sock)
    sock.connectionUpdate = connectionUpdate.bind(sock)
    sock.credsUpdate = saveCreds.bind(sock)
    sock.ev.on('messages.upsert', sock.handler)
    sock.ev.on('connection.update', sock.connectionUpdate)
    sock.ev.on('creds.update', sock.credsUpdate)
    isInit = false
    return true
  }
  await creloadHandler(false)
}

function msToTime(duration) {
  const seconds = Math.floor((duration / 1000) % 60)
  const minutes = Math.floor((duration / (1000 * 60)) % 60)
  const mStr = minutes < 10 ? '0' + minutes : String(minutes)
  const sStr = seconds < 10 ? '0' + seconds : String(seconds)
  return `${mStr} m y ${sStr} s`
}

async function joinChannels(sock) {
  if (!global.ch || typeof sock?.newsletterFollow !== 'function') return
  for (const value of Object.values(global.ch)) {
    if (typeof value === 'string' && value.endsWith('@newsletter')) {
      await sock.newsletterFollow(value).catch(() => {})
    }
  }
}
