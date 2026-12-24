import yts from 'yt-search'
import { downloadYouTubeMedia } from '../lib/ytdl-helper.js'

let handler = async (m, { conn, usedPrefix, command, text }) => {
  if (!global.db.data.chats[m.chat].fDescargas && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ descargas ]* estan desactivados...` }, { quoted: m })
  }

  if (!text) {
    return conn.sendMessage(m.chat, { text: `${mess.example}\n*${usedPrefix + command}* https://youtu.be/xxxx\n\nO escribe el nombre de una canción.` }, { quoted: m })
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

    const buffer = await downloadYouTubeMedia(videoData.url, 'audio')
    const cleanTitle = (videoData.title || 'audio').replace(/[^\w\s-]/gi, '').trim().replace(/\s+/g, '_') || 'audio'
    const fileName = `${cleanTitle}.mp3`
    const fileSizeMB = buffer.length / (1024 * 1024)

    if (fileSizeMB >= 15) {
      await conn.sendMessage(m.chat, { document: buffer, mimetype: 'audio/mpeg', fileName, caption: `🐲 ${videoData.title}` }, { quoted: m })
    } else {
      await conn.sendMessage(m.chat, { audio: buffer, mimetype: 'audio/mpeg', fileName }, { quoted: m })
    }
    await m.react('✅')
  } catch (e) {
    console.error('Error en ytmp3:', e)
    await conn.sendMessage(m.chat, { text: `📍 ${e?.message || e}` }, { quoted: m })
  }
}

handler.command = ['audio', 'ytmp3']
handler.tags = ['descargas']
export default handler
