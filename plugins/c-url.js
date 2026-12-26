import uploadImage from '../lib/uploadImage.js'

const handler = async (m, { conn, command }) => {
  if (!global.db.data.chats[m.chat]?.fConvert && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ convertidor ]* estan desactivados...` }, { quoted: m })
  }

  try {
    const q = m.quoted ? m.quoted : m
    const mime = (q.msg || q).mimetype || ''
    if (!mime) {
      return conn.sendMessage(m.chat, { text: `ᗢ Responda a una imagen, video o archivo para convertirlo en enlace.` }, { quoted: m })
    }

    await m.react('⏰')
    const media = await q.download()
    if (!media?.length) throw new Error('No se pudo descargar el archivo.')

    const link = await uploadImage(media)
    const hostLabel = link.includes('litter.catbox.moe') ? 'LITTERBOX (72h)' : 'CATBOX'
    const expiry = link.includes('litter.catbox.moe') ? '72 horas' : 'No expira'

    const txt = `\t\t【  UPLOAD  :  ${hostLabel}  】

\t𝇈 📍 Archivo subido correctamente.

\t\t⩩ *Enlace* : ${link}
\t\t⩩ *Tamaño* : ${formatBytes(media.length)}
\t\t⩩ *Caducidad* : ${expiry}

> ${global.textbot || ''}`

    await conn.sendMessage(m.chat, { text: txt }, { quoted: m })
    await m.react('✅')
  } catch (error) {
    await conn.sendMessage(m.chat, { text: `📍 ${error?.message || error}` }, { quoted: m })
  }
}

handler.command = ['turl', 'catbox']
export default handler

function formatBytes(bytes) {
  if (!bytes) return '0 B'
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / 1024 ** i).toFixed(2)} ${sizes[i]}`
}
