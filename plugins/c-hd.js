import sharp from 'sharp'

let handler = async (m, { conn }) => {
  if (!global.db.data.chats[m.chat]?.fConvert && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ convertidor ]* estan desactivados...` }, { quoted: m })
  }

  const quoted = m.quoted ? m.quoted : m
  const mime = quoted.mimetype || quoted.msg?.mimetype || ''

  if (!/image\/(jpe?g|png|webp)/i.test(mime)) {
    return conn.sendMessage(m.chat, { text: `🐲  Responda a una imagen para aumentar su calidad (HD 2x).` }, { quoted: m })
  }

  try {
    await m.react('⏰')
    const media = await quoted.download()
    if (!media?.length) throw new Error('No se pudo descargar la imagen.')

    const img = sharp(media)
    const meta = await img.metadata()
    const baseW = meta.width || 800
    const baseH = meta.height || 800
    const scale = Math.max(baseW, baseH) >= 1600 ? 1.5 : 2
    const targetW = Math.min(Math.round(baseW * scale), 2560)
    const targetH = Math.min(Math.round(baseH * scale), 2560)

    const enhanced = await sharp(media)
      .rotate()
      .resize({
        width: targetW,
        height: targetH,
        fit: 'inside',
        kernel: sharp.kernel.lanczos3,
      })
      .sharpen({ sigma: 1.15, m1: 1.0, m2: 2.0 })
      .modulate({ saturation: 1.05 })
      .jpeg({ quality: 95, mozjpeg: true })
      .toBuffer()

    await conn.sendMessage(
      m.chat,
      { image: enhanced, caption: `✓ Imagen mejorada a HD (${targetW}×${targetH})` },
      { quoted: m }
    )
    await m.react('✅')
  } catch (err) {
    await conn.sendMessage(m.chat, { text: `📍 ${err?.message || err}` }, { quoted: m })
  }
}

handler.command = ['hd']
export default handler
