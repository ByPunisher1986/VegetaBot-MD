import axios from 'axios'
import { downloadGenericVideo } from '../lib/ytdl-helper.js'

let handler = async (m, { conn, args, usedPrefix, command }) => {
  if (!global.db.data.chats[m.chat].fDescargas && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ descargas ]* estan desactivados...` }, { quoted: m })
  }

  if (!args[0]) {
    return conn.sendMessage(
      m.chat,
      { text: `ᗢ Proporciona un enlace de Twitter / X.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* https://x.com/xxx/status/123456` },
      { quoted: m }
    )
  }
  const url = args[0]
  if (!/^(https?:\/\/)?(www\.|mobile\.)?(twitter\.com|x\.com)\//i.test(url)) {
    return conn.sendMessage(m.chat, { text: `El enlace ingresado no es valido.` }, { quoted: m })
  }

  try {
    await m.react('⏰')
    const caption = `${global.botname || 'VegetaBot'}\n> ${global.textbot || ''}`

    const fx = await fetchFxTwitter(url).catch(() => ({ tweetFound: false, items: [] }))
    if (fx.items.length) {
      for (const media of fx.items.slice(0, 6)) {
        if (media.type === 'photo') {
          await conn.sendMessage(m.chat, { image: { url: media.url }, caption }, { quoted: m })
        } else {
          await conn.sendMessage(m.chat, { video: { url: media.url }, caption }, { quoted: m })
        }
      }
      await m.react('✅')
      return
    }
    if (fx.tweetFound) {
      return conn.sendMessage(m.chat, { text: `📍 Esta publicación de X/Twitter no contiene videos ni imágenes.` }, { quoted: m })
    }

    const buffer = await downloadGenericVideo(url)
    await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4', caption }, { quoted: m })
    await m.react('✅')
  } catch (error) {
    console.error(error)
    await conn.sendMessage(m.chat, { text: `📍 ${error?.message || error}` }, { quoted: m })
  }
}

handler.command = ['tw', 'twitter', 'x']
export default handler

async function fetchFxTwitter(rawUrl) {
  const match = String(rawUrl).match(/(?:twitter\.com|x\.com)\/([^/\s]+)\/status\/(\d+)/i)
  if (!match) return { tweetFound: false, items: [] }
  const [, user, statusId] = match
  const { data } = await axios.get(`https://api.fxtwitter.com/${user}/status/${statusId}`, {
    timeout: 12000,
    headers: { 'User-Agent': 'VegetaBot-MD/2.5' }
  })
  const tweet = data?.tweet
  if (!tweet) return { tweetFound: false, items: [] }
  const media = tweet.media
  if (!media) return { tweetFound: true, items: [] }
  const items = []
  for (const v of media.videos || []) {
    if (v?.url) items.push({ type: 'video', url: v.url })
  }
  for (const p of media.photos || []) {
    if (p?.url) items.push({ type: 'photo', url: p.url })
  }
  if (!items.length && Array.isArray(media.all)) {
    for (const a of media.all) {
      if (a?.url) items.push({ type: a.type === 'photo' ? 'photo' : 'video', url: a.url })
    }
  }
  return { tweetFound: true, items }
}
