import axios from 'axios'
import { sticker } from '../lib/sticker.js'

async function fetchStickerLyPack(url) {
  const { data: html } = await axios.get(url, {
    timeout: 15000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8'
    }
  })
  const text = String(html || '')
  const titleMatch = text.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)
  const name = titleMatch?.[1]?.replace(/\s*\|\s*Sticker\.ly.*$/i, '').trim() || 'Sticker.ly Pack'
  const imgUrls = [...new Set(
    [...text.matchAll(/https:\/\/stickerly\.pstatic\.net\/sticker_pack\/[^\s"'<>\\]+\.(?:webp|png|jpg)/gi)].map((m) => m[0])
  )]
  if (!imgUrls.length) {
    throw new Error('No se pudieron extraer stickers de ese enlace de Sticker.ly (el pack puede ser privado o requerir app).')
  }
  return { name, author: 'Sticker.ly', stickers: imgUrls.slice(0, 15) }
}

let handler = async (m, { conn, args, usedPrefix, command }) => {
  if (!global.db.data.chats[m.chat].fDescargas && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ descargas ]* estan desactivados...` }, { quoted: m })
  }

  if (!args[0]) {
    return conn.sendMessage(
      m.chat,
      { text: `ᗢ Proporcione un enlace de Sticker.Ly\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* https://sticker.ly/s/xxxx` },
      { quoted: m }
    )
  }

  if (!/sticker\.ly/i.test(args[0])) {
    return conn.sendMessage(m.chat, { text: `El enlace ingresado no es valido.` }, { quoted: m })
  }

  await m.react('⏰')
  try {
    const pack = await fetchStickerLyPack(args[0])
    const info = `· ┄ · ⊸ 𔓕 *StickerLy  :  Download*

\t＃ Pack : *${pack.name}*
\t＃ Stickers : *${pack.stickers.length}*

> ${global.textbot || ''}`.trim()
    await conn.sendMessage(m.chat, { text: info }, { quoted: m })

    for (const stickUrl of pack.stickers) {
      try {
        const res = await axios.get(stickUrl, { responseType: 'arraybuffer', timeout: 12000 })
        const imgBuffer = Buffer.from(res.data)
        const stickerBuf = await sticker(imgBuffer, false, pack.name, pack.author)
        await conn.sendMessage(m.chat, { sticker: stickerBuf }, { quoted: m })
        await new Promise((resolve) => setTimeout(resolve, 600))
      } catch (err) {
        console.log('Error con un sticker:', err.message)
      }
    }
    await m.react('✅')
  } catch (e) {
    await conn.sendMessage(m.chat, { text: `${e?.message || e}` }, { quoted: m })
  }
}

handler.command = ['sly', 'stickerly']
export default handler
