import yts from 'yt-search'
import { downloadYouTubeMedia, resolveSpotifyTrackMeta } from '../lib/ytdl-helper.js'

const handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!global.db.data.chats[m.chat].fDescargas && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ descargas ]* estan desactivados...` }, { quoted: m })
  }

  if (!text) {
    return conn.sendMessage(
      m.chat,
      { text: `ᗢ Proporcione un enlace de Spotify.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* https://open.spotify.com/track/xxx` },
      { quoted: m }
    )
  }

  const urlMatch = text.match(/https?:\/\/(?:open\.)?spotify\.com\/[^\s]+/i)
  if (!urlMatch) {
    return conn.sendMessage(m.chat, { text: `El enlace ingresado no es valido.` }, { quoted: m })
  }

  try {
    await m.react('⏰')
    const meta = await resolveSpotifyTrackMeta(urlMatch[0])
    const query = meta.author && meta.author !== 'Spotify' ? `${meta.title} ${meta.author} audio` : `${meta.title} audio`
    const search = await yts(query)
    const video = search?.videos?.[0]
    if (!video?.url) throw new Error(`No se encontró audio para "${meta.title}".`)

    const audioBuffer = await downloadYouTubeMedia(video.url, 'audio')
    const safeName = `${meta.title}${meta.author && meta.author !== 'Spotify' ? ' - ' + meta.author : ''}`
      .replace(/[\\/:*?"<>|]/g, '')
      .slice(0, 80)

    const mensaje = `· ┄ · ⊸ 𔓕 *Spotify  :  Download*

\t＃ *Titulo* : ${meta.title}
\t＃ *Autor/a* : ${meta.author}
\t＃ *Duracion* : ${video.timestamp || 'Desconocida'}

> ${global.textbot || ''}`

    await conn.sendMessage(m.chat, { text: mensaje }, { quoted: m })
    await conn.sendMessage(
      m.chat,
      { audio: audioBuffer, mimetype: 'audio/mpeg', fileName: `${safeName || 'spotify'}.mp3`, ptt: false },
      { quoted: m }
    )
    await m.react('✅')
  } catch (e) {
    await conn.sendMessage(m.chat, { text: `${e?.message || e}` }, { quoted: m })
  }
}

handler.command = ['spy', 'spotify']
export default handler
