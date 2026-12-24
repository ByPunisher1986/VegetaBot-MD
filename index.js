process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '1'
import './config.js'
import './plugins/_goku.js'
import cfonts from 'cfonts'
import { createRequire } from 'module'
import { fileURLToPath, pathToFileURL } from 'url'
import { platform } from 'process'
import os from 'os'
import { format } from 'util'
import fs, { readdirSync, statSync, unlinkSync, existsSync, mkdirSync, readFileSync, watch } from 'fs'
import yargs from 'yargs'
import { spawn } from 'child_process'
import lodash from 'lodash'
import { alanJsWa } from './plugins/sockets-serbot.js'
import chalk from 'chalk'
import syntaxerror from 'syntax-error'
import pino from 'pino'
import path, { join } from 'path'
import { Boom } from '@hapi/boom'
import { makeWASocket, protoType, serialize } from './lib/simple.js'
import { Low, JSONFile } from 'lowdb'
import qrcode from 'qrcode-terminal'
import pkg from 'google-libphonenumber'
import readline from 'readline'
import NodeCache from 'node-cache'
import {
  DisconnectReason,
  useMultiFileAuthState,
  fetchLatestWaWebVersion,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  jidNormalizedUser,
  Browsers
} from '@whiskeysockets/baileys'

const { PhoneNumberUtil } = pkg
const phoneUtil = PhoneNumberUtil.getInstance()
const { chain } = lodash
const PORT = process.env.PORT || process.env.SERVER_PORT || 3000

const { say } = cfonts
console.log(chalk.greenBright('\nIniciando...'))
say('Goku\nMT', {
  font: 'simpleBlock',
  align: 'center',
  gradient: ['green', 'white']
})
say('Version : ^2.5.6-lt', {
  font: 'console',
  align: 'center',
  colors: ['cyan', 'magenta', 'yellow']
})
protoType()
serialize()

global.__filename = function filename(pathURL = import.meta.url, rmPrefix = platform !== 'win32') {
  return rmPrefix ? /file:\/\/\//.test(pathURL) ? fileURLToPath(pathURL) : pathURL : pathToFileURL(pathURL).toString()
}
global.__dirname = function dirname(pathURL) {
  return path.dirname(global.__filename(pathURL, true))
}
global.__require = function require(dir = import.meta.url) {
  return createRequire(dir)
}

global.timestamp = { start: new Date() }
const __dirname = global.__dirname(import.meta.url)
global.opts = new Object(yargs(process.argv.slice(2)).exitProcess(false).parse())
global.prefix = new RegExp('^[#!./,-]')

global.db = new Low(new JSONFile('database.json'))
global.DATABASE = global.db
global.loadDatabase = async function loadDatabase() {
  if (global.db.READ) {
    return new Promise((resolve) => {
      const interval = setInterval(() => {
        if (!global.db.READ) {
          clearInterval(interval)
          resolve(global.db.data == null ? global.loadDatabase() : global.db.data)
        }
      }, 1000)
    })
  }
  if (global.db.data !== null) return
  global.db.READ = true
  await global.db.read().catch(console.error)
  global.db.READ = null
  global.db.data = {
    users: {},
    chats: {},
    settings: {},
    stats: {},
    ...(global.db.data || {}),
  }
  global.db.chain = chain(global.db.data)
}
await loadDatabase()

const sessionsDir = global.sessions || 'Sessions/Principal'
mkdirSync(sessionsDir, { recursive: true })

const msgRetryCounterCache = new NodeCache({ stdTTL: 0, checkperiod: 0 })
const userDevicesCache = new NodeCache({ stdTTL: 0, checkperiod: 0 })

async function resolveWaVersion() {
  try {
    const res = await fetchLatestWaWebVersion({})
    if (Array.isArray(res?.version) && res.version.length === 3) {
      return res.version
    }
  } catch (err) {
    console.warn(chalk.yellow(`[WA] No se pudo obtener fetchLatestWaWebVersion (${err.message}), usando respaldo...`))
  }
  try {
    const res = await fetchLatestBaileysVersion()
    if (Array.isArray(res?.version) && res.version.length === 3) {
      return res.version
    }
  } catch {}
  return [2, 3000, 1058448691]
}

function hasValidRegisteredCreds(filePath) {
  if (!existsSync(filePath)) return false
  try {
    const parsed = JSON.parse(readFileSync(filePath, 'utf8'))
    return Boolean(parsed && parsed.registered === true && parsed.me?.id)
  } catch {
    return false
  }
}

const credsPath = join(sessionsDir, 'creds.json')
const hasExistingCreds = hasValidRegisteredCreds(credsPath)

if (!hasExistingCreds && existsSync(credsPath)) {
  console.log(chalk.yellow(`[AUTH] Sesión incompleta o corrupta detectada en "${sessionsDir}". Limpiando para iniciar vinculación limpia...`))
  try {
    fs.rmSync(sessionsDir, { recursive: true, force: true })
    mkdirSync(sessionsDir, { recursive: true })
  } catch (err) {
    console.warn(chalk.yellow(`[AUTH] No se pudo limpiar "${sessionsDir}": ${err.message}`))
  }
}

let phoneNumber = global.botNumber || (typeof global.opts.phone === 'string' ? global.opts.phone : '')
const methodCodeQR = process.argv.includes('qr') || process.argv.includes('--qr')
const methodCode = !!phoneNumber || process.argv.includes('code') || process.argv.includes('--code')
const colors = chalk.bold.white
const qrOption = chalk.yellowBright
const textOption = chalk.yellow

let opcion = methodCodeQR ? '1' : methodCode ? '2' : undefined
let addNumber = ''

if (!hasExistingCreds) {
  let rl = null
  const ask = (texto) => {
    if (!rl) rl = readline.createInterface({ input: process.stdin, output: process.stdout })
    return new Promise((resolve) => rl.question(texto, resolve))
  }

  try {
    if (!opcion) {
      if (process.stdin.isTTY) {
        do {
          opcion = (await ask(
            colors('👋🏻 Selecciona una opción\n') +
            qrOption('1. Con código QR\n') +
            textOption('2. Con código de texto de 8 dígitos\n--> ')
          )).trim()
          if (!/^[1-2]$/.test(opcion)) {
            console.log(chalk.bold.redBright('Solo se permite 1 o 2.'))
          }
        } while (opcion !== '1' && opcion !== '2')
      } else {
        opcion = '1'
        console.log(chalk.yellow('[AUTH] Terminal no interactiva detectada; usando modo QR por defecto.'))
      }
    }

    if (opcion === '2') {
      if (phoneNumber) {
        addNumber = String(phoneNumber).replace(/[^0-9]/g, '')
      } else if (process.stdin.isTTY) {
        do {
          phoneNumber = await ask(
            chalk.bgBlack(chalk.bold.greenBright(`📍  Por favor, ingresa el número de WhatsApp (con código de país, ej: 5491122334455).\n${chalk.bold.magentaBright('---> ')}`))
          )
          phoneNumber = phoneNumber.replace(/\D/g, '')
          if (phoneNumber && !phoneNumber.startsWith('+')) {
            phoneNumber = `+${phoneNumber}`
          }
        } while (!await isValidPhoneNumber(phoneNumber))
        addNumber = phoneNumber.replace(/\D/g, '')
      } else {
        console.log(chalk.yellow('[AUTH] Sin número configurado (global.botNumber o --phone) en entorno sin TTY; cambiando a QR.'))
        opcion = '1'
      }
    }
  } finally {
    if (rl) rl.close()
  }
}

let waVersion = await resolveWaVersion()
console.log(chalk.cyan(`[WA] Protocolo WhatsApp Web: v${waVersion.join('.')}`))

let { state, saveCreds } = await useMultiFileAuthState(sessionsDir)
const waLogger = pino({ level: process.env.LOG_LEVEL || 'warn' })

function buildConnectionOptions(authState, version) {
  return {
    logger: waLogger,
    browser: Browsers.ubuntu('Chrome'),
    auth: {
      creds: authState.creds,
      keys: makeCacheableSignalKeyStore(authState.keys, pino({ level: 'error' })),
    },
    markOnlineOnConnect: false,
    generateHighQualityLinkPreview: true,
    syncFullHistory: false,
    getMessage: async (key) => {
      try {
        if (!key?.id) return undefined
        const msg = globalThis.conn?.loadMessage?.(key.id)
        return msg?.message || undefined
      } catch {
        return undefined
      }
    },
    msgRetryCounterCache,
    userDevicesCache,
    defaultQueryTimeoutMs: undefined,
    cachedGroupMetadata: async (jid) => globalThis.conn?.chats?.[jid]?.metadata || undefined,
    version,
    keepAliveIntervalMs: 55000,
    maxIdleTimeMs: 60000,
  }
}

let connectionOptions = buildConnectionOptions(state, waVersion)
global.conn = makeWASocket(connectionOptions)
conn.isInit = false
conn.well = false

let pairingRequested = false
let isReconnecting = false
let reconnectAttempts = 0
let consecutive405 = 0

process.on('uncaughtException', console.error)
process.on('unhandledRejection', (reason) => {
  console.error('Rechazo no manejado detectado:', reason)
})

let isInit = true
let handler = await import('./handler.js')

global.reloadHandler = async function (restatConn) {
  try {
    const Handler = await import(`./handler.js?update=${Date.now()}`).catch(console.error)
    if (Object.keys(Handler || {}).length) handler = Handler
  } catch (e) {
    console.error(e)
  }
  if (restatConn) {
    const oldChats = global.conn?.chats || {}
    try {
      global.conn?.ws?.close()
    } catch {}
    global.conn?.ev?.removeAllListeners()
    global.conn = makeWASocket(connectionOptions, { chats: oldChats })
    isInit = true
  }
  if (!isInit) {
    conn.ev.off('messages.upsert', conn.handler)
    conn.ev.off('connection.update', conn.connectionUpdate)
    conn.ev.off('creds.update', conn.credsUpdate)
  }
  conn.handler = handler.handler.bind(global.conn)
  conn.connectionUpdate = connectionUpdate.bind(global.conn)
  conn.credsUpdate = saveCreds.bind(global.conn)
  conn.ev.on('messages.upsert', conn.handler)
  conn.ev.on('connection.update', conn.connectionUpdate)
  conn.ev.on('creds.update', conn.credsUpdate)
  isInit = false
  return true
}

const pluginFolder = global.__dirname(join(__dirname, './plugins/index'))
const pluginFilter = (filename) => /\.js$/.test(filename)
global.plugins = {}

async function filesInit() {
  for (const filename of readdirSync(pluginFolder).filter(pluginFilter)) {
    try {
      const file = global.__filename(join(pluginFolder, filename))
      const module = await import(file)
      global.plugins[filename] = module.default || module
    } catch (e) {
      conn.logger.error(`Error cargando plugin '${filename}':`, e)
      delete global.plugins[filename]
    }
  }
}
await filesInit()

await global.reloadHandler()

if (!opts['test']) {
  if (global.db) {
    setInterval(async () => {
      if (global.db.data) await global.db.write().catch(console.error)
      if (opts['autocleartmp'] && (global.support || {}).find) {
        const localTmp = join(__dirname, 'tmp')
        if (existsSync(localTmp)) {
          spawn('find', [localTmp, '-mindepth', '1', '-maxdepth', '1', '-type', 'f', '!', '-name', 'goku.php', '-amin', '+3', '-delete'])
        }
      }
    }, 30 * 1000)
  }
}

function scheduleReconnect(refreshVersion = false, immediate = false) {
  if (isReconnecting) return
  isReconnecting = true
  const delayMs = immediate ? 1500 : Math.min(30000, 2000 * Math.pow(2, Math.min(reconnectAttempts, 4)))
  if (!immediate) reconnectAttempts++
  console.log(chalk.yellow(`→ Reconectando el Bot Principal en ${Math.round(delayMs / 1000)}s${immediate ? ' (reinicio requerido 515)' : ` (intento #${reconnectAttempts})`}...`))
  setTimeout(async () => {
    try {
      if (refreshVersion) {
        waVersion = await resolveWaVersion()
        console.log(chalk.cyan(`[WA] Versión actualizada: v${waVersion.join('.')}`))
      }
      const auth = await useMultiFileAuthState(sessionsDir)
      state = auth.state
      saveCreds = auth.saveCreds
      connectionOptions = buildConnectionOptions(state, waVersion)
      pairingRequested = false
      await global.reloadHandler(true)
      global.timestamp.connect = new Date()
    } catch (err) {
      console.error(chalk.red('[WA] Error al reconectar:'), err)
    } finally {
      isReconnecting = false
    }
  }, delayMs)
}

async function connectionUpdate(update) {
  const { connection, lastDisconnect, isNewLogin, qr } = update
  global.stopped = connection
  if (isNewLogin) conn.isInit = true
  if (global.db.data == null) await loadDatabase()

  if (qr) {
    if (opcion === '2' && addNumber && !conn.authState.creds.registered) {
      if (!pairingRequested) {
        pairingRequested = true
        try {
          let codeBot = await conn.requestPairingCode(addNumber)
          codeBot = codeBot?.match(/.{1,4}/g)?.join('-') || codeBot
          console.log(chalk.bold.white(chalk.bgGreen(' CODIGO DE VINCULACION: ')), chalk.bold.yellowBright(codeBot))
          console.log(chalk.cyan('→ Abre WhatsApp > Dispositivos vinculados > Vincular con número de teléfono e ingresa el código.'))
        } catch (err) {
          pairingRequested = false
          console.error(chalk.red('Error al solicitar el código de emparejamiento:'), err?.message || err)
        }
      }
    } else {
      console.log(chalk.green.bold('Escanea este código QR en WhatsApp (Dispositivos vinculados), expira en ~40 segundos...'))
      qrcode.generate(qr, { small: true })
    }
  }

  if (connection === 'open') {
    reconnectAttempts = 0
    consecutive405 = 0
    pairingRequested = false
    if (conn.user?.id) {
      conn.user.jid = conn.decodeJid(conn.user.id)
    }
    const userJid = conn.user?.id ? jidNormalizedUser(conn.user.id) : 'desconocido'
    const userName = conn.user?.name || conn.user?.verifiedName || 'Desconocido'
    console.log(chalk.green.bold(`[ ✅ ] Conectado a WhatsApp como ${userName} (${userJid}).`))
    void joinChannels(conn).catch(() => {})
  }

  if (connection === 'close') {
    const rawErr = lastDisconnect?.error
    const boomErr = rawErr ? (rawErr.isBoom ? rawErr : new Boom(rawErr)) : null
    const reason = boomErr?.output?.statusCode || rawErr?.output?.statusCode || 0
    const errMsg = boomErr?.message || rawErr?.message || 'desconocido'

    console.log(chalk.red(`[WA] Conexión cerrada (código ${reason}): ${errMsg}`))

    if (reason === DisconnectReason.restartRequired || reason === 515) {
      scheduleReconnect(false, true)
      return
    }

    if (reason === DisconnectReason.loggedOut || reason === 401) {
      console.log(chalk.bold.redBright(`→ Sesión cerrada o credenciales inválidas (${reason}). Elimina "${sessionsDir}" y vuelve a iniciar para vincular de nuevo.`))
      return
    }

    if (reason === DisconnectReason.connectionReplaced || reason === 440) {
      console.log(chalk.bold.redBright('→ Sesión reemplazada por otro proceso activo (440). Cierra la otra instancia antes de reiniciar.'))
      return
    }

    if (reason === 405) {
      consecutive405++
      if (consecutive405 >= 3) {
        console.log(chalk.bold.redBright(`→ WhatsApp rechazó el handshake repetidamente (405). Borra "${sessionsDir}" o revisa la conectividad/versión de Baileys.`))
        return
      }
      scheduleReconnect(true)
      return
    }

    scheduleReconnect(false)
  }
}

global.rutaJadiBot = join(__dirname, `./${global.jadi}`)
if (global.alanWasock) {
  if (!existsSync(global.rutaJadiBot)) {
    mkdirSync(global.rutaJadiBot, { recursive: true })
    console.log(chalk.bold.cyan(`📍 La carpeta: ${global.jadi} se creó correctamente.`))
  } else {
    console.log(chalk.bold.cyan(`📍 La carpeta: ${global.jadi} ya está creada.`))
  }
  const readRutaJadiBot = readdirSync(global.rutaJadiBot)
  for (const gjbts of readRutaJadiBot) {
    const botPath = join(global.rutaJadiBot, gjbts)
    if (!statSync(botPath).isDirectory()) continue
    const readBotPath = readdirSync(botPath)
    if (readBotPath.includes('creds.json')) {
      alanJsWa({ alanJsPath: botPath, m: null, conn, args: [], usedPrefix: '/', command: 'serbot' })
    }
  }
}

global.reload = async (_ev, filename) => {
  if (filename && pluginFilter(filename)) {
    const dir = global.__filename(join(pluginFolder, filename), true)
    if (filename in global.plugins) {
      if (existsSync(dir)) conn.logger.info(` updated plugin - '${filename}'`)
      else {
        conn.logger.warn(`deleted plugin - '${filename}'`)
        return delete global.plugins[filename]
      }
    } else conn.logger.info(`new plugin - '${filename}'`)
    const err = syntaxerror(readFileSync(dir), filename, {
      sourceType: 'module',
      allowAwaitOutsideFunction: true,
    })
    if (err) conn.logger.error(`syntax error while loading '${filename}'\n${format(err)}`)
    else {
      try {
        const module = await import(`${global.__filename(dir)}?update=${Date.now()}`)
        global.plugins[filename] = module.default || module
      } catch (e) {
        conn.logger.error(`error require plugin '${filename}'\n${format(e)}`)
      } finally {
        global.plugins = Object.fromEntries(Object.entries(global.plugins).sort(([a], [b]) => a.localeCompare(b)))
      }
    }
  }
}
Object.freeze(global.reload)
watch(pluginFolder, global.reload)

async function _quickTest() {
  const test = await Promise.all([
    spawn('ffmpeg'),
    spawn('ffprobe'),
    spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-filter_complex', 'color', '-frames:v', '1', '-f', 'webp', '-']),
    spawn('convert'),
    spawn('magick'),
    spawn('gm'),
    spawn('find', ['--version']),
  ].map((p) => {
    return Promise.race([
      new Promise((resolve) => {
        p.on('close', (code) => {
          resolve(code !== 127)
        })
      }),
      new Promise((resolve) => {
        p.on('error', () => resolve(false))
      })
    ])
  }))
  const [ffmpeg, ffprobe, ffmpegWebp, convert, magick, gm, find] = test
  global.support = { ffmpeg, ffprobe, ffmpegWebp, convert, magick, gm, find }
  Object.freeze(global.support)
}

setInterval(() => {
  const tmpDir = join(__dirname, 'tmp')
  if (!existsSync(tmpDir)) return
  const cutoff = Date.now() - 3 * 60 * 1000
  try {
    for (const file of readdirSync(tmpDir)) {
      if (file === 'goku.php' || file.startsWith('.')) continue
      const filePath = join(tmpDir, file)
      const st = statSync(filePath)
      if (st.isFile() && st.mtimeMs < cutoff) {
        unlinkSync(filePath)
      }
    }
  } catch (err) {
    console.warn(chalk.gray(`[tmp] Error limpiando temporales: ${err.message}`))
  }
}, 60 * 1000)

_quickTest().catch(console.error)

async function isValidPhoneNumber(number) {
  try {
    number = String(number).replace(/\s+/g, '')
    if (number.startsWith('+521')) {
      number = '+52' + number.slice(4)
    }
    const parsedNumber = phoneUtil.parseAndKeepRawInput(number)
    return phoneUtil.isValidNumber(parsedNumber)
  } catch {
    return false
  }
}

async function joinChannels(sock) {
  if (!global.ch || typeof sock?.newsletterFollow !== 'function') return
  for (const value of Object.values(global.ch)) {
    if (typeof value === 'string' && value.endsWith('@newsletter')) {
      await sock.newsletterFollow(value).catch(() => {})
    }
  }
}
