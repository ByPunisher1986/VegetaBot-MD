import { downloadGenericVideo } from '../lib/ytdl-helper.js'
import { facebookdl } from '../lib/facebookdl.js'

let handler = async (m, { conn, usedPrefix, command, args }) => {
  if (!global.db.data.chats[m.chat].fDescargas && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ descargas ]* estan desactivados...` }, { quoted: m })
  }

  try {
    if (!args[0]) {
      return conn.sendMessage(
        m.chat,
        { text: `ᗢ Proporcione un enlace de Facebook.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* https://www.facebook.com/xxx` },
        { quoted: m }
      )
    }
    const url = args[0]
    if (!/facebook\.com|fb\.watch|fb\.me/i.test(url)) {
      return conn.sendMessage(m.chat, { text: `El enlace ingresado no es valido.` }, { quoted: m })
    }

    await m.react('⏰')
    const caption = `${global.botname || 'VegetaBot'}\n> ${global.textbot || ''}`

    try {
      const buffer = await downloadGenericVideo(url)
      await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4', caption }, { quoted: m })
      await m.react('✅')
      return
    } catch {}

    const fbRes = await facebookdl(url).catch(() => null)
    const videoList = Array.isArray(fbRes?.video) ? fbRes.video : (Array.isArray(fbRes?.data) ? fbRes.data : [])
    let bestUrl = null
    for (const item of videoList) {
      const candidate = typeof item?.download === 'function' ? await item.download().catch(() => null) : item?.url
      if (candidate && /^https?:\/\//i.test(candidate)) {
        bestUrl = candidate
        break
      }
    }
    if (!bestUrl) {
      throw new Error('No se pudo descargar el video de Facebook. Verifica que el video sea público.')
    }

    await conn.sendMessage(m.chat, { video: { url: bestUrl }, caption }, { quoted: m })
    await m.react('✅')
  } catch (error) {
    await conn.sendMessage(m.chat, { text: `${error?.message || error}` }, { quoted: m })
  }
}

handler.command = ['fb', 'facebook']
export default handler
