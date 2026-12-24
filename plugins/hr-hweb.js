import fetch from 'node-fetch'
import dns from 'dns/promises'
import net from 'net'

function isPrivateIp(ip) {
  if (!ip) return true
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number)
    return (
      parts[0] === 10 ||
      parts[0] === 127 ||
      parts[0] === 0 ||
      (parts[0] === 169 && parts[1] === 254) ||
      (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
      (parts[0] === 192 && parts[1] === 168)
    )
  }
  const lower = ip.toLowerCase()
  return lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')
}

let handler = async (m, { conn, args, usedPrefix, command }) => {
  if (!global.db.data.chats[m.chat].fAjustes && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ herramientas ]* estan desactivados...` }, { quoted: m })
  }

  if (!args[0]) {
    return conn.sendMessage(m.chat, { text: `ᗢ Proporcione un enlace de HTML para sacar su codigo.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* https://example.com` }, { quoted: m })
  }

  try {
    const parsed = new URL(args[0])
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return conn.sendMessage(m.chat, { text: `📍 Solo se permiten enlaces http/https.` }, { quoted: m })
    }
    const host = parsed.hostname.toLowerCase()
    if (host === 'localhost' || host.endsWith('.local') || (net.isIP(host) && isPrivateIp(host))) {
      return conn.sendMessage(m.chat, { text: `📍 Enlace bloqueado por seguridad.` }, { quoted: m })
    }
    const resolved = await dns.lookup(host, { all: true }).catch(() => [])
    if (resolved.some((r) => isPrivateIp(r.address))) {
      return conn.sendMessage(m.chat, { text: `📍 Enlace bloqueado por seguridad.` }, { quoted: m })
    }

    await m.react('⏰')
    const res = await fetch(parsed.href, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; GokuBot/2.5)' },
      timeout: 15000,
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const rawHtml = await res.text()
    const html = rawHtml.slice(0, 3500) + (rawHtml.length > 3500 ? '\n... (truncado)' : '')

    const infoHtml = `· ┄ · ⊸ 𔓕 *Codigo  :  HTML*
> Se ha extraido la pagina web con exito.

⊹ Pagina : ${parsed.href}

\`\`\`${html}\`\`\``

    await conn.sendMessage(m.chat, { text: infoHtml.trim() }, { quoted: m })
    await m.react('✅')
  } catch (e) {
    await conn.sendMessage(m.chat, { text: `📍 ${e?.message || e}` }, { quoted: m })
  }
}

handler.command = ['htmlweb', 'hweb']
export default handler
