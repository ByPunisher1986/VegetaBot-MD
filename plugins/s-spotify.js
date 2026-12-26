import axios from 'axios'
import yts from 'yt-search'
import { downloadYouTubeMedia } from '../lib/ytdl-helper.js'

const CACHE_TIME = 10 * 60 * 1000
const spotifyCache = {}

function formatDuration(sec) {
  const s = Number(sec) || 0
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${String(r).padStart(2, '0')}`
}

async function searchTracks(query) {
  try {
    const { data } = await axios.get(`https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=10`, {
      timeout: 10000,
      headers: { 'User-Agent': 'Mozilla/5.0' }
    })
    if (Array.isArray(data?.data) && data.data.length) {
      return data.data.map((t) => ({
        title: t.title || 'Sin título',
        artist: t.artist?.name || 'Desconocido',
        duration: formatDuration(t.duration),
        url: t.link || ''
      }))
    }
  } catch {}
  const yt = await yts(query)
  return (yt?.videos || []).slice(0, 10).map((v) => ({
    title: v.title,
    artist: v.author?.name || 'YouTube',
    duration: v.timestamp || '¿?',
    url: v.url
  }))
}

var handler = async (m, { text, conn, usedPrefix, command }) => {
  if (!global.db.data.chats[m.chat].fSearch && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍 Los comandos de *[ búsquedas ]* están desactivados...` }, { quoted: m })
  }

  if (!text) {
    return conn.sendMessage(
      m.chat,
      { text: `ᗢ Proporcione una búsqueda musical.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* Shape of You` },
      { quoted: m }
    )
  }

  try {
    await m.react('⏰')
    const results = await searchTracks(text)
    if (!results.length) {
      return conn.sendMessage(m.chat, { text: `No se encontraron resultados para: *${text}*` }, { quoted: m })
    }

    spotifyCache[m.sender] = { results, timestamp: Date.now() }

    let caption = `· ┄ · ⊸ 𔓕 *Spotify / Música  :  Search*\n\n`
    caption += `\t＃ *Búsqueda* : ${text}\n`
    caption += `\t＃ *Resultados* : *${results.length}* canciones\n\n`
    caption += `📍 Responda con un número del *1* al *${results.length}* para descargar.\n\n`

    for (let i = 0; i < results.length; i++) {
      const track = results[i]
      caption += `*${i + 1}.* ${track.title} — _${track.artist}_ (${track.duration})\n`
    }
    caption += `\n> ${global.textbot || ''}`

    await conn.sendMessage(m.chat, { text: caption }, { quoted: m })
    await m.react('✅')
  } catch (e) {
    console.error('Error en comando spotifys:', e)
    await conn.sendMessage(m.chat, { text: `${e?.message || e}` }, { quoted: m })
  }
}

handler.before = async (m, { conn }) => {
  if (!m.text) return false
  const match = m.text.trim().match(/^(\d{1,2})$/)
  if (!match) return false

  const userCache = spotifyCache[m.sender]
  if (!userCache) return false

  const index = parseInt(match[1], 10) - 1
  if (Date.now() - userCache.timestamp > CACHE_TIME) {
    delete spotifyCache[m.sender]
    await conn.sendMessage(m.chat, { text: `📍 La lista ha expirado. Vuelva a usar el comando.` }, { quoted: m })
    return true
  }
  const track = userCache.results[index]
  if (!track) return false

  try {
    await m.react('⏰')
    let ytUrl = /youtu\.be|youtube\.com/i.test(track.url) ? track.url : null
    if (!ytUrl) {
      const res = await yts(`${track.title} ${track.artist} audio`)
      ytUrl = res?.videos?.[0]?.url
    }
    if (!ytUrl) throw new Error('No se encontró fuente de audio para esa canción.')

    const audioBuffer = await downloadYouTubeMedia(ytUrl, 'audio')
    const fileName = `${track.title} - ${track.artist}`.replace(/[\\/:*?"<>|]/g, '').slice(0, 80) + '.mp3'
    await conn.sendMessage(
      m.chat,
      { audio: audioBuffer, fileName, mimetype: 'audio/mpeg', ptt: false },
      { quoted: m }
    )
    await m.react('✅')
    return true
  } catch (e) {
    console.error('Error al descargar en spotifys:', e)
    await conn.sendMessage(m.chat, { text: `${e?.message || e}` }, { quoted: m })
    return true
  }
}

handler.command = ['spotifys', 'sp', 'spys']
export default handler
