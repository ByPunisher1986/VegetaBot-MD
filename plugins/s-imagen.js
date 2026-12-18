import axios from 'axios'
import * as cheerio from 'cheerio'
import { generateWAMessageFromContent, generateWAMessage, delay as waDelay } from '@whiskeysockets/baileys'
const handler = async (m, { conn, text, usedPrefix, command }) => {
if (!global.db.data.chats[m.chat].fSearch && m.isGroup) {
return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ búsquedas ]* estan desactivados...` }, { quoted: m })
}

async function sendAlbumMessage(jid, medias, options = {}) {
if (typeof jid !== "string") { throw new TypeError(`jid must be string, received: ${jid}`) }
if (!Array.isArray(medias) || medias.length < 2) { throw new RangeError("Minimum 2 media required") }
for (const media of medias) {
if (!media.type || (media.type !== "image" && media.type !== "video")) { throw new TypeError(`Invalid media type: ${media.type}`) }
if (!media.data || (!media.data.url && !Buffer.isBuffer(media.data))) { throw new TypeError(`Invalid media data`) }}
const caption = options.text || options.caption || ""
const delay = !isNaN(options.delay) ? options.delay : 500
delete options.text
delete options.caption
delete options.delay
const album = generateWAMessageFromContent(jid, {
messageContextInfo: {},
albumMessage: {
expectedImageCount: medias.filter(m => m.type === "image").length,
expectedVideoCount: medias.filter(m => m.type === "video").length,
...(options.quoted ? { contextInfo: { remoteJid: options.quoted.key.remoteJid, fromMe: options.quoted.key.fromMe, stanzaId: options.quoted.key.id, participant: options.quoted.key.participant || options.quoted.key.remoteJid, quotedMessage: options.quoted.message }} : {}),
}}, {})
await conn.relayMessage(album.key.remoteJid, album.message, { messageId: album.key.id })
for (let i = 0; i < medias.length; i++) {
const { type, data } = medias[i]
const mediaMsg = await generateWAMessage(album.key.remoteJid, { [type]: data, ...(i === 0 ? { caption } : {}) }, { upload: conn.waUploadToServer })
mediaMsg.message.messageContextInfo = { messageAssociation: { associationType: 1, parentMessageKey: album.key }, }
await conn.relayMessage(mediaMsg.key.remoteJid, mediaMsg.message, { messageId: mediaMsg.key.id })
await waDelay(delay) }
return album
}

if (!text) return conn.sendMessage(m.chat, { text: `ᗢ Proporcione un texto para buscar imágenes.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* Arboles` }, { quoted: m })
try {
await m.react('⏰')
const res = await getGoogleImageSearch(text)
const urls = await res.getAll()
if (urls.length < 2) return conn.sendMessage(m.chat, { text: `No hay suficientes imagenes.` }, { quoted: m })
const medias = urls.slice(0, 10).map(url => ({ type: 'image', data: { url } }))
const respuesta = `· ┄ · ⊸ 𔓕 *Images  :  Search*

\t＃ *Busqueda* : ${text}
\t＃ *Imagenes* : *10* imagenes
\t＃ *Fuente* : Google

> ${textbot}`
await sendAlbumMessage(m.chat, medias, { caption: respuesta, quoted: m })
await m.react('✅')
} catch (error) {
conn.sendMessage(m.chat, { text: `${error.message}` }, { quoted: m })
}}

handler.command = ['imagen', 'image']

export default handler

function getGoogleImageSearch(query) {
  return {
    getAll: async () => {
      const urls = []
      try {
        const res = await axios.get('https://www.bing.com/images/search', {
          params: { q: query, form: 'HDRSC2' },
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' },
          timeout: 12000,
        })
        const $ = cheerio.load(res.data)
        $('a.iusc').each((_, el) => {
          const mAttr = $(el).attr('m')
          if (!mAttr) return
          try {
            const parsed = JSON.parse(mAttr)
            if (typeof parsed?.murl === 'string' && /^https?:\/\//i.test(parsed.murl)) {
              urls.push(parsed.murl)
            }
          } catch {}
        })
      } catch {}
      if (urls.length) return [...new Set(urls)]
      try {
        const res = await axios.get('https://commons.wikimedia.org/w/api.php', {
          params: { action: 'query', generator: 'search', gsrsearch: query, gsrnamespace: 6, gsrlimit: 10, prop: 'imageinfo', iiprop: 'url', format: 'json' },
          timeout: 10000,
        })
        const pages = Object.values(res.data?.query?.pages || {})
        for (const p of pages) {
          const u = p?.imageinfo?.[0]?.url
          if (typeof u === 'string' && /\.(jpe?g|png|webp)(\?|$)/i.test(u)) urls.push(u)
        }
      } catch {}
      return [...new Set(urls)]
    },
    async getRandom() {
      const all = await this.getAll()
      return all[Math.floor(Math.random() * all.length)] || null
    },
  }
}
