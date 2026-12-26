import { watchFile, unwatchFile } from "fs"
import chalk from "chalk"
import axios from "axios"
import { fileURLToPath } from "url"
import path from "path"
import fs from "fs"

const __configDir = path.dirname(fileURLToPath(import.meta.url))

function loadDotEnv(envPath) {
  try {
    if (!fs.existsSync(envPath)) return
    const content = fs.readFileSync(envPath, "utf8")
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim()
      if (!line || line.startsWith("#")) continue
      const eqIdx = line.indexOf("=")
      if (eqIdx <= 0) continue
      const key = line.slice(0, eqIdx).trim()
      let val = line.slice(eqIdx + 1).trim()
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1)
      }
      if (key && !(key in process.env)) {
        process.env[key] = val
      }
    }
  } catch (e) {
    console.error("[config] Error leyendo .env:", e.message)
  }
}

function parseNumberList(raw) {
  if (!raw) return []
  const list = Array.isArray(raw) ? raw : String(raw).split(/[,;\r\n]+/)
  return [...new Set(list.map((v) => String(v).replace(/[^0-9]/g, "")).filter((v) => v.length >= 7))]
}

function loadLocalOwnersJson(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"))
    return parsed && typeof parsed === "object" ? parsed : null
  } catch (e) {
    console.error("[config] Error leyendo owners.local.json:", e.message)
    return null
  }
}

loadDotEnv(path.join(__configDir, ".env"))
const localOwners = loadLocalOwnersJson(path.join(__configDir, "owners.local.json"))

// Owners por defecto (para cambiarlos sin tocar config.js y sin romper ,fix, usa .env -> OWNER_NUMBERS o owners.local.json)
const DEFAULT_OWNERS = [ "5493873655135", "34686630246", "34636445091", "5493873634786", "573108625104", "51959842633", "51957626299" ]
const envOwners = parseNumberList(process.env.OWNER_NUMBERS)
const jsonOwners = parseNumberList(localOwners?.owner || localOwners?.owners)
const envMods = parseNumberList(process.env.MOD_NUMBERS)
const jsonMods = parseNumberList(localOwners?.mods)

//Owner
global.botNumber = String(process.env.BOT_NUMBER || localOwners?.botNumber || "").replace(/[^0-9]/g, "")
global.owner = envOwners.length ? envOwners : (jsonOwners.length ? jsonOwners : DEFAULT_OWNERS)

//Roles
global.suittag = global.owner.length ? [global.owner[0]] : ["5493873655135"]
global.prems = []
global.mods = envMods.length ? envMods : jsonMods

global.libreria = "mx-baileys"
global.vs = "^2.5.6-lt"
global.nameqr = "Punisher-Created"
global.sessions = "Sessions/Principal"
global.jadi = "Sessions/SubBot"
global.alanWasock = true



global.mess = {
example: '*Ejemplo de uso:*',
unlink: '*Enlace inválido para la solicitud.*\n- Verifica que sea un enlace correcto.',
nosear: '*No se encontraron datos que coincidan con tu búsqueda...*',
neces: '*Se requieren al menos 2 elementos...*',
fallo: '*No se pudo obtener la metadata...*',
noapi: '*Estado de la API: (código de error: X)...*',
succs: '[ ✓ ]  *Comando ejecutado con éxito..*.',
socket: '*Solo los [ sub-bots ] pueden usar este comando...*',
amigoss: '*Solo amigos agregados por el propietario..."'
}

global.fargs = {
  prop: '㊙️  *No puedes usar este comando...*',
  dAdmin: '㊙️  *Solo administradores del bot...*',
  moder: '㊙️  *Solo moderadores...*',
  prem: '㊙️  *Solo usuarios premium...*',
  grupo: '㊙️  *Solo en chats grupales...*',
  privado: '㊙️  *Solo en chats individuales...*',
  admins: '㊙️  *Solo administradores...*',
  bAdmin: '㊙️  *Solo si el bot es administrador...*',
  registro: '㊙️  *Añade tu nombre a la lista de usuarios.*\n\n> *Por ejemplo:*\n*#new* Punisher',
  amigos: '㊙️  *Solo amigos agendados por @Punisher...*',
  estric: '㊙️  *Comando restringido...*'
}

global.botname = "𝐆𝐨𝐤𝐮𝐁𝐨𝐭 - 𝐁𝐲 𝐉𝐮𝐚𝐧𝟏𝟗𝟖𝟔"
global.botcanal = "https://whatsapp.com/channel/0029VaSZsS14Y9lhQYCFvO0w"
global.botgrupo = ""
global.botgroup = global.botgrupo
global.textbot = "« ᴀɪ-ᴅʀɪᴠᴇɴ ᴡʜᴀᴛsᴀᴘᴘ ᴇxᴘᴇʀɪᴇɴᴄᴇ »"
global.gokuImg = "https://files.catbox.moe/3rhs2g.jpg"
global.toruImg = global.gokuImg
global.gokuMenu = "https://files.catbox.moe/m63ros.jpg"
global.currency = "GokuCoins"
global.currency2 = "Tickes"
global.emoji = "🐲"
global.toem = "🐉"
global.toem2 = "🔖"
global.toruCh = "https://files.catbox.moe/9b9myu.jpg"
global.anuncios = global.anuncios || "📍 No hay anuncios registrados aún."

global.ch = {
ch1: "120363148987849046@newsletter",
ch2: "120363195436416919@newsletter",
ch3: "120363234822910701@newsletter",
ch4: "120363248027382788@newsletter",
ch5: "120363405626996983@newsletter",
ch6: "120363263357160092@newsletter",
ch7: "120363422011302677@newsletter"
}

let file = fileURLToPath(import.meta.url)
watchFile(file, () => {
unwatchFile(file)
console.log(chalk.greenBright("Update 'config.js'"))
import(`${file}?update=${Date.now()}`)
})

