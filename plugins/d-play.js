import yts from 'yt-search'
import { downloadYouTubeMedia } from '../lib/ytdl-helper.js'

const CACHE_TIME = 5 * 60 * 1000 // 5 minutos
let playCache = {}

let handler = async (m, { conn, text, usedPrefix, command }) => {
if (!global.db.data.chats[m.chat].fDescargas && m.isGroup) {
return conn.sendMessage(m.chat, { text: `*« 🐲 »*  Los comandos de *[ descargas ]* estan desactivados...` }, { quoted: m })
}

/*const botJid = conn.user.jid
let settings = global.db.data.settings[botJid]

const botName = settings?.nameBot || global.botname
const botDesc = settings?.descBot || global.textbot
const emox = settings?.emBot || global.emoji*/

if (!text) {
return conn.sendMessage(m.chat, { text: `${mess.example}\n*${usedPrefix + command}* Golden Brown\n\nO puede proporcionar un enlace.` }, { quoted: m })
}

try {
await m.react('⏰')

let videoData;

// Verificar si es un enlace de YouTube
if (/^(?:https?:\/\/)?(?:www\.|m\.|music\.)?youtu\.?be/.test(text)) {
// Es un enlace directo
const videoId = text.match(/(?:youtu\.be\/|youtube\.com(?:\/embed\/|\/v\/|\/watch\?v=|\/watch\?.+&v=))([^&\n?#]+)/)?.[1]

if (!videoId) {
return conn.sendMessage(m.chat, { text: mess.unlink }, { quoted: m })
}

const searchResult = await yts({ videoId })
videoData = searchResult
} else {

const search = await yts(text)

if (!search.videos || search.videos.length === 0) {
return conn.sendMessage(m.chat, { text: mess.nosear }, { quoted: m })
}

videoData = search.videos[0]
}

let caption = `> ${videoData.title}
❒ *Autor* » ${videoData.author.name}
❒ *Duracion* » ${videoData.timestamp}
❒ *Vistas* » ${videoData.views.toLocaleString()}
❒ *Publicado* » ${videoData.ago}
❒ *Enlace* » ${videoData.url}

🐲 Responda con los siguientes formatos:
\`Video\` o \`Videodoc\`
\`Audio\` o \`Audiodoc\`

> ${textbot}`
//const thumbnails = videoData.thumbnail
let mensajeEnviado
try {
mensajeEnviado = await conn.sendMessage(m.chat, {
text: caption,
contextInfo: {
forwardingScore: 1,
isForwarded: false,
externalAdReply: {
showAdAttribution: false,
renderLargerThumbnail: true,
title: "⫶☰ YouTube : Play",
body: botname,
containsAutoReply: true,
mediaType: 1,
thumbnailUrl: videoData.thumbnail,
sourceUrl: videoData.url || ''
}
}
}, { quoted: m })
} catch {
mensajeEnviado = await conn.sendMessage(m.chat, { text: caption }, { quoted: m })
}

// Guardar en caché
const messageId = mensajeEnviado?.key?.id
if (!messageId) return

playCache[messageId] = { 
videoData: videoData,
timestamp: Date.now(),
chat: m.chat,
activo: true,
expirado: false
}

// Timer de 3 minutos
setTimeout(() => {
if (playCache[messageId] && playCache[messageId].activo && !playCache[messageId].expirado) {
playCache[messageId].expirado = true
playCache[messageId].activo = false

//conn.sendMessage(m.chat, { text: `⏰La búsqueda de YouTube ha expirado.\n- Usa *[ ${usedPrefix + command} ]* para buscar de nuevo.` })

setTimeout(() => {
delete playCache[messageId]
}, 10000)
}
}, CACHE_TIME)

} catch (error) {
console.error('Error en play:', error)
await conn.sendMessage(m.chat, { text: `${error.message}` }, { quoted: m })
}
}

handler.before = async (m, { conn, usedPrefix }) => {
if (!m.text) return false
if (m.isBaileys) return false
if (!m.quoted) return false

const messageId = m.quoted.id
const searchCache = messageId ? playCache[messageId] : null

if (!searchCache) return false

if (searchCache.expirado || !searchCache.activo) {
if (!searchCache.mensajeMostrado) {
searchCache.mensajeMostrado = true
//await conn.sendMessage(m.chat, { text: `⏰La búsqueda ha expirado.\n\n> Vuelve a usar el comando de búsqueda.` }, { quoted: m })
}
return true
}

const input = m.text.trim().toLowerCase()
let formato = null
let asDoc = false

// Detectar formato
if (input === '1' || input === 'audio') {
formato = 'audio'
asDoc = false
} else if (input === '2' || input === 'video') {
formato = 'video'
asDoc = false
} else if (input === '3' || input === 'audio-doc' || input === 'audiodoc') {
formato = 'audio'
asDoc = true
} else if (input === '4' || input === 'video-doc' || input === 'videodoc') {
formato = 'video'
asDoc = true
} else {
return false
}

const videoData = searchCache.videoData
//const botName = global.botname
//const botDesc = global.textbot

try {
await m.react('⏰')

const mimeType = formato === 'audio' ? 'audio/mpeg' : 'video/mp4'
const fileExt = formato === 'audio' ? 'mp3' : 'mp4'
const cleanTitle = (videoData.title || 'media').replace(/[^\w\s-]/gi, '').trim().replace(/\s+/g, '_') || 'media'
const fileName = `${cleanTitle}.${fileExt}`

let buffer
try {
  buffer = await downloadYouTubeMedia(videoData.url, formato)
} catch (dlErr) {
  return conn.sendMessage(m.chat, { text: `📍 ${dlErr?.message || dlErr}` }, { quoted: m })
}

const fileSizeMB = buffer.length / (1024 * 1024)

if (asDoc) {
  await conn.sendMessage(m.chat, { document: buffer, mimetype: mimeType, fileName, caption: `🐲 ${videoData.title}` }, { quoted: m })
} else if (formato === 'audio') {
  if (fileSizeMB >= 15) {
    await conn.sendMessage(m.chat, { document: buffer, mimetype: mimeType, fileName, caption: `🐲 Enviado como documento por exceder *15MB*` }, { quoted: m })
  } else {
    await conn.sendMessage(m.chat, { audio: buffer, mimetype: mimeType, fileName }, { quoted: m })
  }
} else {
  if (fileSizeMB >= 20) {
    await conn.sendMessage(m.chat, { document: buffer, mimetype: mimeType, fileName, caption: `🐲 Enviado como documento por exceder *20MB*` }, { quoted: m })
  } else {
    await conn.sendMessage(m.chat, { video: buffer, mimetype: mimeType, fileName, caption: `🐲 ${videoData.title}` }, { quoted: m })
  }
}

await m.react('✅')

} catch (error) {
console.error('Error al descargar:', error)
await conn.sendMessage(m.chat, { text: `${error.message}` }, { quoted: m })
}

return true
}

handler.command = ['play', 'play2', 'ytplay']
handler.tags = ["descargas"]
export default handler

async function tryAPI(url) {
try {
const res = await fetch(url)
const data = await res.json()
if (data?.status) return data
} catch {}
try {
const res = await fetch(url)
return await res.json()
} catch {
return null
}
}

async function formatSize(bytes) {
const units = ['B', 'KB', 'MB', 'GB']
let i = 0
if (!bytes || isNaN(bytes)) return 'Desconocido'
while (bytes >= 1024 && i < units.length - 1) {
bytes /= 1024
i++
}
return `${bytes.toFixed(2)} ${units[i]}`
}

async function getSize(url) {
try {
const res = await axios.head(url)
const length = res.headers['content-length']
return length ? parseInt(length, 10) : null
} catch {
return null
}
}
