import axios from 'axios'
import { downloadGenericVideo } from '../lib/ytdl-helper.js'

let handler = async (m, { conn, args, usedPrefix, command }) => {
  if (!global.db.data.chats[m.chat].fDescargas && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ descargas ]* estan desactivados...` }, { quoted: m })
  }

  if (!args[0]) {
    return conn.sendMessage(
      m.chat,
      { text: `ᗢ Proporciona un enlace de Instagram.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* https://www.instagram.com/reel/xxxx/` },
      { quoted: m }
    )
  }
  const url = args[0]
  if (!/instagram\.com/i.test(url)) {
    return conn.sendMessage(m.chat, { text: `El enlace ingresado no es valido.` }, { quoted: m })
  }

  try {
    await m.react('⏰')
    const caption = `${global.botname || 'VegetaBot'}\n> ${global.textbot || ''}`

    const res = await igdl(url).catch(() => null)
    if (res && !res.error) {
      if (res.type === 'video' && res.video_url) {
        await conn.sendMessage(m.chat, { video: { url: res.video_url }, caption }, { quoted: m })
        await m.react('✅')
        return
      }
      if (Array.isArray(res.images) && res.images.length) {
        for (const img of res.images.slice(0, 6)) {
          await conn.sendMessage(m.chat, { image: { url: img }, caption }, { quoted: m })
        }
        await m.react('✅')
        return
      }
    }

    const buffer = await downloadGenericVideo(url)
    await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4', caption }, { quoted: m })
    await m.react('✅')
  } catch (error) {
    console.error(error)
    await conn.sendMessage(m.chat, { text: `${error?.message || error}` }, { quoted: m })
  }
}

handler.command = ['instagram', 'ig']
export default handler

async function ig(url) {
  try {
    const e = 'https://igram.website/content.php?url=' + encodeURIComponent(url)
    const { data } = await axios.post(e, '', {
      timeout: 12000,
      headers: {
        accept: '*/*',
        'content-type': 'application/x-www-form-urlencoded',
        referer: 'https://igram.website/',
        'user-agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36'
      }
    })
    return data
  } catch (e) {
    return { error: e.message }
  }
}

function parse(html) {
  const clean = String(html).replace(/\n|\t/g, '')
  const videoMatch = [...clean.matchAll(/<source src="([^"]+)/g)].map((x) => x[1])
  let imageMatch = [...clean.matchAll(/<img src="([^"]+)/g)].map((x) => x[1])
  if (imageMatch.length > 0) imageMatch = imageMatch.slice(1)
  return {
    is_video: videoMatch.length > 0,
    videos: videoMatch,
    images: imageMatch
  }
}

async function igdl(url) {
  const raw = await ig(url)
  if (!raw || !raw.html) return { error: 'error' }
  const parsed = parse(raw.html)
  return {
    type: parsed.is_video ? 'video' : 'image',
    video_url: parsed.is_video && parsed.videos.length > 0 ? parsed.videos[0] : null,
    images: parsed.is_video ? [] : parsed.images
  }
}
