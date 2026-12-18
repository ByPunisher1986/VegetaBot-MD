import fetch from 'node-fetch'
import axios from 'axios'
import * as cheerio from 'cheerio'
import mime from 'mime-types'

async function scrapeMediafire(url) {
  const { data: html } = await axios.get(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' },
    timeout: 15000,
  })
  const $ = cheerio.load(html)
  const fileUrl = $('#downloadButton').attr('href') || $('a.input.popsok').attr('href')
  if (!fileUrl || !/^https?:\/\//i.test(fileUrl)) {
    throw new Error('No se encontró el enlace directo de descarga en MediaFire.')
  }
  const fileTitle = $('.dl-btn-label').attr('title') || $('.filename').first().text().trim() || decodeURIComponent(fileUrl.split('/').pop()?.split('?')[0] || 'archivo')
  const sizeMatch = $('#downloadButton').text().match(/\(([^)]+)\)/)
  const fileSize = sizeMatch?.[1]?.trim() || $('.details li').first().text().trim() || 'Desconocido'
  const fileMime = mime.lookup(fileTitle) || 'application/octet-stream'
  return { fileUrl, fileTitle, fileSize, fileMime }
}

let handler = async (m, {conn, args, usedPrefix, command}) => {
if (!global.db.data.chats[m.chat].fDescargas && m.isGroup) {
return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ descargas ]* estan desactivados...` }, { quoted: m })
}

let infoXd = `ᗢ Proporcione un enlace de Mediafire.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* https://www.mediafire.com/xxxx/xxxx`
if (!args[0]) return conn.sendMessage(m.chat, { text: infoXd }, { quoted: m })
const url = args[0]
if (!/^https?:\/\/(www\.)?mediafire\.com/i.test(url)) return conn.sendMessage(m.chat, { text: `El enlace ingresado no es válido.` }, { quoted: m })
await m.react('⏰')
try {
const { fileUrl, fileTitle, fileSize, fileMime } = await scrapeMediafire(url)
const caption = `· ┄ · ⊸ 𔓕 *Mediafire  :  Download*

\t＃ *Titulo* : ${fileTitle}
\t＃ *Tamaño* : ${fileSize}
\t＃ *Paquete* : ${fileMime}

> ${textbot}`.trim()
let thumb = null
try { thumb = Buffer.from(await (await fetch(`https://files.catbox.moe/293guw.jpg`)).arrayBuffer()) } catch {}
await conn.sendMessage(m.chat, { text: caption, mentions: [m.sender], ...(thumb ? { contextInfo: { externalAdReply: { title: "⧿ Mediafire : Download ⧿", body: botname, thumbnail: thumb, sourceUrl: null, mediaType: 1, renderLargerThumbnail: false } } } : {}) }, { quoted: m })
await conn.sendFile(m.chat, fileUrl, fileTitle, `${botname}\n> ${textbot}`, m, null, {mimetype: fileMime, asDocument: true})
await m.react('✅')
} catch (e) {
await conn.sendMessage(m.chat, { text: `${e.message}` }, { quoted: m })
}
}

handler.command = ["mf", "mfire", "mediafire"]
export default handler
