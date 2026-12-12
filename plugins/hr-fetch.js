import fetch from 'node-fetch'
import { format } from 'util'
import dns from 'dns/promises'
import net from 'net'

const MAX_BYTES = 20 * 1024 * 1024

function isPrivateIp(ip) {
  if (!net.isIP(ip)) return true
  if (ip === '::1' || ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80:')) return true
  if (ip.startsWith('::ffff:')) ip = ip.slice(7)
  const parts = ip.split('.').map(Number)
  if (parts.length !== 4 || parts.some(Number.isNaN)) return false
  const [a, b] = parts
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  )
}

async function assertPublicUrl(rawUrl) {
  const parsed = new URL(rawUrl)
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Solo se permiten enlaces http/https.')
  }
  const host = parsed.hostname.toLowerCase()
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Acceso denegado a direcciones locales o internas.')
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error('Acceso denegado a direcciones IP privadas.')
    return parsed.href
  }
  const records = await dns.lookup(host, { all: true })
  if (!records.length || records.some((r) => isPrivateIp(r.address))) {
    throw new Error('Acceso denegado: el dominio resuelve a una IP interna.')
  }
  return parsed.href
}

const handler = async (m, { conn, text }) => {
  if (!global.db.data.chats[m.chat].fAjustes && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ herramientas ]* estan desactivados...` }, { quoted: m })
  }

  if (m.fromMe) return
  if (!/^https?:\/\//i.test(text || '')) {
    return conn.sendMessage(m.chat, { text: 'Proporcione un enlace de cualquier página.' }, { quoted: m })
  }

  try {
    const safeUrl = await assertPublicUrl(text.trim())
    await m.react('⏰')
    const res = await fetch(safeUrl, { redirect: 'follow' })
    const contentLength = Number(res.headers.get('content-length') || 0)
    if (contentLength > MAX_BYTES) {
      return conn.sendMessage(m.chat, { text: `Archivo demasiado grande (Content-Length: ${contentLength} bytes).` }, { quoted: m })
    }
    const contentType = res.headers.get('content-type') || ''
    if (!/text|json/i.test(contentType)) {
      return conn.sendFile(m.chat, safeUrl, 'file', text, m)
    }
    let txt = await res.text()
    try {
      txt = format(JSON.parse(txt))
    } catch {}
    await conn.sendMessage(m.chat, { text: String(txt).slice(0, 65536) }, { quoted: m })
    await m.react('✅')
  } catch (err) {
    await conn.sendMessage(m.chat, { text: `📍  ${err.message}` }, { quoted: m })
  }
}

handler.help = ['get']
handler.tags = ['tools']
handler.command = ['fetch', 'get']

export default handler
