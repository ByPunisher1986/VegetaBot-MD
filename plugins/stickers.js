import { sticker, addExif } from '../lib/sticker.js'
import axios from 'axios'
import sharp from 'sharp'

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms))

const fetchSticker = async (text, attempt = 1) => {
  try {
    const response = await axios.get('https://skyzxu-brat.hf.space/brat', {
      params: { text },
      responseType: 'arraybuffer',
      timeout: 15000,
    })
    return Buffer.from(response.data)
  } catch (error) {
    if (error.response?.status === 429 && attempt <= 3) {
      const retryAfter = Number(error.response.headers['retry-after']) || 5
      await delay(retryAfter * 1000)
      return fetchSticker(text, attempt + 1)
    }
    throw error
  }
}

const fetchStickerVideo = async (text) => {
  const response = await axios.get('https://skyzxu-brat.hf.space/brat-animated', {
    params: { text },
    responseType: 'arraybuffer',
    timeout: 20000,
  })
  if (!response.data) throw new Error('Error al obtener el video de la API.')
  return Buffer.from(response.data)
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function wrapText(text, maxChars = 26) {
  const words = String(text || '').trim().split(/\s+/)
  const lines = []
  let line = ''
  for (const w of words) {
    if ((line + ' ' + w).trim().length <= maxChars) {
      line = (line + ' ' + w).trim()
    } else {
      if (line) lines.push(line)
      line = w.length > maxChars ? w.slice(0, maxChars) : w
    }
    if (lines.length >= 4) break
  }
  if (line && lines.length < 4) lines.push(line)
  return lines.length ? lines : ['...']
}

async function renderQuotePng(name, text, avatarUrl) {
  const safeName = escapeXml(String(name || 'Usuario').slice(0, 28))
  const lines = wrapText(text, 24).map(escapeXml)
  const lineHeight = 36
  const bubbleH = Math.max(120, 74 + lines.length * lineHeight + 24)
  const bubbleY = Math.round((512 - bubbleH) / 2)
  const bubbleX = 114
  const bubbleW = 376

  let avatarDataUri = ''
  if (avatarUrl) {
    try {
      const res = await axios.get(avatarUrl, { responseType: 'arraybuffer', timeout: 6000 })
      const resized = await sharp(Buffer.from(res.data)).resize(80, 80, { fit: 'cover' }).png().toBuffer()
      avatarDataUri = `data:image/png;base64,${resized.toString('base64')}`
    } catch {}
  }

  const initials = escapeXml((String(name || 'U').trim()[0] || 'U').toUpperCase())
  const textTspans = lines
    .map((l, i) => `<tspan x="${bubbleX + 24}" dy="${i === 0 ? 0 : lineHeight}">${l}</tspan>`)
    .join('')

  const svg = `<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <clipPath id="avClip"><circle cx="58" cy="${bubbleY + 42}" r="38"/></clipPath>
    </defs>
    <circle cx="58" cy="${bubbleY + 42}" r="38" fill="#25D366"/>
    ${avatarDataUri
      ? `<image href="${avatarDataUri}" x="20" y="${bubbleY + 4}" width="76" height="76" clip-path="url(#avClip)"/>`
      : `<text x="58" y="${bubbleY + 54}" text-anchor="middle" font-family="Arial, sans-serif" font-size="34" font-weight="bold" fill="#ffffff">${initials}</text>`}
    <rect x="${bubbleX}" y="${bubbleY}" width="${bubbleW}" height="${bubbleH}" rx="22" ry="22" fill="#1f2c34"/>
    <text x="${bubbleX + 24}" y="${bubbleY + 38}" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="#53bdeb">${safeName}</text>
    <text x="${bubbleX + 24}" y="${bubbleY + 78}" font-family="Arial, sans-serif" font-size="28" fill="#e9edef">${textTspans}</text>
  </svg>`

  return sharp(Buffer.from(svg)).png().toBuffer()
}

const handler = async (m, { conn, text, args, command, usedPrefix }) => {
  if (!global.db.data.chats[m.chat]?.fStickers && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ stickers ]* estan desactivados...` }, { quoted: m })
  }

  try {
    const userId = m.sender
    const packstickers = global.db.data.users[userId] || {}
    const texto1 = packstickers.text1 || global.packsticker || '• New Sticker'
    const texto2 = packstickers.text2 || global.packsticker2 || global.botname || 'VegetaBot'

    switch (command) {
      case 'brat': {
        const input = m.quoted?.text || text
        if (!input) return conn.sendMessage(m.chat, { text: `Ingrese un texto para crear un sticker brat.\n\n• Por ejemplo:\n*${usedPrefix + command}* Hola` }, { quoted: m })
        await m.react('⏰')
        const buffer = await fetchSticker(input)
        const stiker = await sticker(buffer, false, texto1, texto2)
        if (!stiker) throw new Error('No se pudo generar el sticker.')
        await conn.sendMessage(m.chat, { sticker: stiker }, { quoted: m })
        await m.react('✅')
        break
      }

      case 'bratv': {
        const input = m.quoted?.text || text
        if (!input) return conn.sendMessage(m.chat, { text: `Ingrese un texto para crear un sticker brat animado.\n\n• Por ejemplo:\n*${usedPrefix + command}* Hola` }, { quoted: m })
        await m.react('⏰')
        const videoBuffer = await fetchStickerVideo(input)
        const stickerBuffer = await sticker(videoBuffer, null, texto1, texto2)
        await conn.sendMessage(m.chat, { sticker: stickerBuffer }, { quoted: m })
        await m.react('✅')
        break
      }

      case 'emojix': {
        if (!text || !text.includes('+')) {
          return conn.sendMessage(m.chat, { text: `Ponga dos emojis separados por + para combinarlos.\n\n• Por ejemplo:\n*${usedPrefix + command}* 😘+😂` }, { quoted: m })
        }
        const [emoji1, emoji2] = text.split('+').map(s => s.trim())
        if (!emoji1 || !emoji2) {
          return conn.sendMessage(m.chat, { text: `Faltan emojis. Ejemplo: *${usedPrefix + command}* 😘+😂` }, { quoted: m })
        }
        await m.react('⏰')
        const mixUrl = `https://emojik.vercel.app/s/${encodeURIComponent(emoji1)}_${encodeURIComponent(emoji2)}?size=512`
        const res = await axios.get(mixUrl, { responseType: 'arraybuffer', timeout: 12000, validateStatus: () => true })
        if (res.status !== 200 || !res.data?.byteLength) {
          throw new Error('Esa combinación de emojis no existe en Emoji Kitchen. Prueba con otros emojis.')
        }
        const stiker = await sticker(Buffer.from(res.data), false, texto1, texto2)
        if (!stiker) throw new Error('No se pudo convertir la combinación a sticker.')
        await conn.sendMessage(m.chat, { sticker: stiker }, { quoted: m })
        await m.react('✅')
        break
      }

      case 'qc': {
        const textFinal = (args.join(' ') || m.quoted?.text || '').trim()
        if (!textFinal) {
          return conn.sendMessage(m.chat, { text: `Escriba un texto (o responda a un mensaje) para crear el sticker.\n\n• Por ejemplo:\n*${usedPrefix + command}* Hola.` }, { quoted: m })
        }
        await m.react('⏰')
        const target = m.quoted ? await m.quoted.sender : m.sender
        const targetTag = String(target || '').split('@')[0]
        const pp = await conn.profilePictureUrl(target, 'image').catch(() => null)
        const nombre = global.db.data.users[target]?.name || await conn.getName(target).catch(() => '') || targetTag || 'Usuario'
        const mentionRegex = targetTag ? new RegExp(`@${targetTag}`, 'g') : null
        const frase = (mentionRegex ? textFinal.replace(mentionRegex, '') : textFinal).trim() || textFinal
        if (frase.length > 100) {
          return conn.sendMessage(m.chat, { text: `📍  El texto no debe superar los 100 caracteres.` }, { quoted: m })
        }
        const pngBuffer = await renderQuotePng(nombre, frase, pp)
        const stiker = await sticker(pngBuffer, false, texto1, texto2)
        if (!stiker) throw new Error('No se pudo generar el sticker de cita.')
        await conn.sendMessage(m.chat, { sticker: stiker }, { quoted: m })
        await m.react('✅')
        break
      }

      case 'take':
      case 'wm': {
        if (!m.quoted) return conn.sendMessage(m.chat, { text: `Responda a un sticker para cambiar el pack/autor.` }, { quoted: m })
        await m.react('⏰')
        const stickerData = await m.quoted.download()
        if (!stickerData) return conn.sendMessage(m.chat, { text: `📍  No se ha podido realizar la conversión.` }, { quoted: m })
        const parts = text.split(/[\u2022|]/).map(p => p.trim())
        const nuevoPack = parts[0] || texto1
        const nuevoAutor = parts[1] || texto2
        const exif = await addExif(stickerData, nuevoPack, nuevoAutor)
        await conn.sendMessage(m.chat, { sticker: exif }, { quoted: m })
        await m.react('✅')
        break
      }
    }
  } catch (e) {
    await conn.sendMessage(m.chat, { text: `📍 ${e?.message || e}` }, { quoted: m })
  }
}

handler.tags = ['sticker']
handler.help = ['brat', 'bratv', 'emojimix', 'qc', 'take', 'robar', 'wm']
handler.command = ['brat', 'bratv', 'emojix', 'qc', 'take', 'wm']

export default handler
