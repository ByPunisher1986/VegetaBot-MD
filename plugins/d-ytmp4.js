import yts from 'yt-search'
import { downloadYouTubeMedia } from '../lib/ytdl-helper.js'

let handler = async (m, { conn, usedPrefix, command, text }) => {
  if (!global.db.data.chats[m.chat].fDescargas && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ descargas ]* estan desactivados...` }, { quoted: m })
  }

  if (!text) {
    return conn.sendMessage(m.chat, { text: `${mess.example}\n*${usedPrefix + command}* https://youtu.be/xxxx\n\nO escribe el nombre de un video.` }, { quoted: m })
  }

  try {
    await m.react('⏰')
    let videoData
    if (/^(?:https?:\/\/)?(?:www\.|m\.|music\.)?youtu\.?be/.test(text)) {
      const videoId = text.match(/(?:youtu\.be\/|youtube\.com(?:\/embed\/|\/v\/|\/watch\?v=|\/watch\?.+&v=|\/shorts\/))([^&\n?#]+)/)?.[1]
      if (!videoId) return conn.sendMessage(m.chat, { text: mess.unlink }, { quoted: m })
      videoData = await yts({ videoId })
    } else {
      const search = await yts(text)
      if (!search.videos?.length) return conn.sendMessage(m.chat, { text: mess.nosear }, { quoted: m })
      videoData = search.videos[0]
    }

    const buffer = await downloadYouTubeMedia(videoData.url, 'video')
    const cleanTitle = (videoData.title || 'video').replace(/[^\w\s-]/gi, '').trim().replace(/\s+/g, '_') || 'video'
    const fileName = `${cleanTitle}.mp4`
    const fileSizeMB = buffer.length / (1024 * 1024)

    if (fileSizeMB >= 20) {
      await conn.sendMessage(m.chat, { document: buffer, mimetype: 'video/mp4', fileName, caption: `🐲 ${videoData.title}` }, { quoted: m })
    } else {
      await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4', fileName, caption: `🐲 ${videoData.title}` }, { quoted: m })
    }
    await m.react('✅')
  } catch (e) {
    console.error('Error en ytmp4:', e)
    await conn.sendMessage(m.chat, { text: `📍 ${e?.message || e}` }, { quoted: m })
  }
}

handler.command = ['video', 'ytmp4']
handler.tags = ['descargas']
export default handler
