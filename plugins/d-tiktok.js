import axios from 'axios'
import { downloadGenericVideo } from '../lib/ytdl-helper.js'

let handler = async (m, { conn, usedPrefix, command, text }) => {
  if (!global.db.data.chats[m.chat].fDescargas && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ descargas ]* estan desactivados...` }, { quoted: m })
  }

  if (!text) {
    return conn.sendMessage(
      m.chat,
      { text: `ᗢ Proporcione un enlace de TikTok.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* https://vm.tiktok.com/xxxx/` },
      { quoted: m }
    )
  }

  try {
    const regex = /https?:\/\/(?:www\.|vm\.|vt\.|m\.)?tiktok\.com\/[^\s]+/i
    const match = (m.text || text).match(regex)
    if (!match) {
      return conn.sendMessage(m.chat, { text: `El enlace ingresado no es valido.` }, { quoted: m })
    }

    const url = match[0]
    await m.react('⏰')
    const caption = `${global.botname || 'VegetaBot'}\n> ${global.textbot || ''}`

    // 1. Intentar tikwm (rápido si está arriba y soporta carruseles de imágenes)
    try {
      const { data: json } = await axios.get(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}&hd=1`, {
        timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0' }
      })
      if (json?.code === 0 && json.data) {
        const d = json.data
        if (Array.isArray(d.images) && d.images.length) {
          for (const imgUrl of d.images.slice(0, 8)) {
            await conn.sendMessage(m.chat, { image: { url: imgUrl }, caption }, { quoted: m })
          }
          await m.react('✅')
          return
        }
        const videoUrl = d.hdplay || d.play || d.wmplay
        if (videoUrl) {
          await conn.sendMessage(m.chat, { video: { url: videoUrl }, caption, gifPlayback: false }, { quoted: m })
          await m.react('✅')
          return
        }
      }
    } catch {}

    // 2. Respaldo robusto con yt-dlp
    const buffer = await downloadGenericVideo(url)
    await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4', caption, gifPlayback: false }, { quoted: m })
    await m.react('✅')
  } catch (err) {
    console.error(err)
    await conn.sendMessage(m.chat, { text: `${err?.message || err}` }, { quoted: m })
  }
}

handler.command = ['tiktok', 'tt']
export default handler
