import axios from 'axios'
import * as cheerio from 'cheerio'
import { generateWAMessageFromContent, generateWAMessage, delay as waDelay } from '@whiskeysockets/baileys'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

async function searchPinterestImages(query) {
  const { data } = await axios.get('https://www.bing.com/images/search', {
    params: { q: `${query} pinterest`, form: 'HDRSC2' },
    headers: { 'User-Agent': UA },
    timeout: 12000,
  })
  const $ = cheerio.load(data)
  const pinUrls = []
  const otherUrls = []
  $('a.iusc').each((_, el) => {
    try {
      const parsed = JSON.parse($(el).attr('m') || '{}')
      const url = parsed?.murl
      if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
        if (/pinimg\.com/i.test(url)) pinUrls.push(url)
        else otherUrls.push(url)
      }
    } catch {}
  })
  return [...new Set([...pinUrls, ...otherUrls])]
}

async function sendAlbumMessage(conn, jid, medias, options = {}) {
  const caption = options.text || options.caption || ''
  const delay = !isNaN(options.delay) ? options.delay : 500
  const album = generateWAMessageFromContent(jid, {
    messageContextInfo: {},
    albumMessage: {
      expectedImageCount: medias.filter(m => m.type === 'image').length,
      expectedVideoCount: medias.filter(m => m.type === 'video').length,
      ...(options.quoted ? { contextInfo: { remoteJid: options.quoted.key.remoteJid, fromMe: options.quoted.key.fromMe, stanzaId: options.quoted.key.id, participant: options.quoted.key.participant || options.quoted.key.remoteJid, quotedMessage: options.quoted.message } } : {}),
    },
  }, {})
  await conn.relayMessage(album.key.remoteJid, album.message, { messageId: album.key.id })
  for (let i = 0; i < medias.length; i++) {
    const { type, data } = medias[i]
    const mediaMsg = await generateWAMessage(album.key.remoteJid, { [type]: data, ...(i === 0 ? { caption } : {}) }, { upload: conn.waUploadToServer })
    mediaMsg.message.messageContextInfo = { messageAssociation: { associationType: 1, parentMessageKey: album.key } }
    await conn.relayMessage(mediaMsg.key.remoteJid, mediaMsg.message, { messageId: mediaMsg.key.id })
    await waDelay(delay)
  }
  return album
}

const handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!global.db.data.chats[m.chat]?.fSearch && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ búsquedas ]* estan desactivados...` }, { quoted: m })
  }

  if (!text) return conn.sendMessage(m.chat, { text: `ᗢ Proporcione una busqueda de imagenes en Pinterest\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* Osos` }, { quoted: m })
  try {
    await m.react('⏰')
    const imgs = await searchPinterestImages(text)
    if (!imgs.length) return conn.sendMessage(m.chat, { text: `No se han encontrado imagenes.` }, { quoted: m })
    const maxItems = Math.min(imgs.length, 5)
    const picked = imgs.slice(0, maxItems)
    const caption = `· ┄ · ⊸ 𔓕 *Pinterest : Search*\n\n\t＃ *Busqueda* : ${text}\n\t＃ *Resultado* : *${maxItems}* imagenes\n\t＃ *Fuente* : Pinterest\n\n> ${global.textbot || ''}`

    if (picked.length >= 2) {
      try {
        const medias = picked.map(url => ({ type: 'image', data: { url } }))
        await sendAlbumMessage(conn, m.chat, medias, { caption, quoted: m })
        await m.react('✅')
        return
      } catch {}
    }

    for (let i = 0; i < picked.length; i++) {
      await conn.sendMessage(m.chat, { image: { url: picked[i] }, ...(i === 0 ? { caption } : {}) }, { quoted: m }).catch(() => {})
    }
    await m.react('✅')
  } catch (e) {
    await conn.sendMessage(m.chat, { text: `📍 ${e?.message || e}` }, { quoted: m })
  }
}

handler.command = ['pinimg']
export default handler
