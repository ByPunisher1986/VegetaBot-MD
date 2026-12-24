import yts from 'yt-search'
import { downloadYouTubeMedia } from '../lib/ytdl-helper.js'

const MAX_FILE_SIZE_MB = 20
const CACHE_TIME = 10 * 60 * 1000
let ytCache = {}

var handler = async (m, { text, conn, usedPrefix, command }) => {
if (!text) return conn.sendMessage(m.chat, { text: `ᗢ Proporcione una busqueda en YouTube.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* Golden Brown` }, { quoted: m })

try {
await m.react('⏰')
const results = await yts(text)
const videos = results.videos.slice(0, 10)
if (!videos.length) return conn.sendMessage(m.chat, { text: `No se encontraron resultados...` }, { quoted: m })

ytCache[m.sender] = { results: videos, timestamp: Date.now() }

let caption = `· ┄ · ⊸ 𔓕 *YouTube  :  Search*\n\n`
caption += `\t＃ *Busqueda* : ${text}\n`
caption += `\t＃ *Resultados* : *${videos.length}* results\n`
caption += `\t＃ *Fuente* : YouTube\n\n\n`

for (let i = 0; i < videos.length; i++) {
const v = videos[i]
caption += `⧡ *${i + 1}* : ${v.title}\n`
caption += `⧡ *Duración* : ${v.timestamp || '¿?'}\n`
caption += `⧡ *Publicado* : ${v.ago || '¿?'}\n`
caption += `⧡ *Vistas* : ${toNum(v.views)}\n\n\n`
}

caption += `> ${textbot}`

const thumbYoutu = (await conn.getFile(videos[0].thumbnail))?.data
await conn.sendMessage(m.chat, { text: caption, mentions: [m.sender], contextInfo: { externalAdReply: { title: "⧿ YouTube : Search ⧿", body: botname, thumbnail: thumbYoutu, sourceUrl: null, mediaType: 1, renderLargerThumbnail: false }}}, { quoted: m })
//await conn.sendMessage(m.chat, { image: { url: videos[0].thumbnail }, caption }, { quoted: m })

await m.react('✅')
} catch (e) {
await conn.sendMessage(m.chat, { text: `${e.message}` }, { quoted: m })
}
}

handler.before = async (m, { conn }) => {
if (!m.text) return false
const match = m.text.trim().match(/^(a|v)(\d{1,2})$/i)
if (!match) return false

const userCache = ytCache[m.sender]
if (!userCache) return false

const type = match[1].toLowerCase() === 'a' ? 'audio' : 'video'
const index = parseInt(match[2]) - 1

if (Date.now() - userCache.timestamp > CACHE_TIME) {
delete ytCache[m.sender]
await conn.sendMessage(m.chat, { text: `📍  La lista ha expirado, vuelva a usar el comando.` }, { quoted: m })
return true
}
if (!userCache.results[index]) return false

const video = userCache.results[index]

try {
await m.react('⏰')

const buffer = await downloadYouTubeMedia(video.url, type)
const ext = type === 'audio' ? 'mp3' : 'mp4'
const mime = type === 'audio' ? 'audio/mpeg' : 'video/mp4'
const cleanTitle = (video.title || 'media').replace(/[^\w\s-]/gi, '').trim().replace(/\s+/g, '_') || 'media'
const mb = buffer.length / (1024 * 1024)
const sendAsDoc = mb > (type === 'audio' ? 15 : MAX_FILE_SIZE_MB)
const caption = `${botname}\n> ${textbot}`

if (sendAsDoc) {
await conn.sendMessage(m.chat, { document: buffer, fileName: `${cleanTitle}.${ext}`, mimetype: mime, caption }, { quoted: m })
} else if (type === 'audio') {
await conn.sendMessage(m.chat, { audio: buffer, fileName: `${cleanTitle}.mp3`, mimetype: mime, ptt: false }, { quoted: m })
} else {
await conn.sendMessage(m.chat, { video: buffer, fileName: `${cleanTitle}.mp4`, mimetype: mime, caption }, { quoted: m })
}

await m.react('✅')
} catch (e) {
await conn.sendMessage(m.chat, { text: `📍 ${e?.message || e}` }, { quoted: m })
}
return true
}

handler.command = ['youtube', 'yts']
export default handler

function toNum(number) {
if (number >= 1000 && number < 1000000) { return (number / 1000).toFixed(1) + 'k' } else if (number >= 1000000) { return (number / 1000000).toFixed(1) + 'M' } else if (number <= -1000 && number > -1000000) { return (number / 1000).toFixed(1) + 'k' } else if (number <= -1000000) { return (number / 1000000).toFixed(1) + 'M' } else { return number.toString() }
}

