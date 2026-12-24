import fetch from 'node-fetch'

async function fetchWikiSummary(query) {
  const headers = { 'User-Agent': 'GokuBot/2.5 (WhatsApp Bot)' }
  const direct = await fetch(`https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`, { headers, timeout: 15000 })
  if (direct.ok) {
    const data = await direct.json()
    if (data?.title && data?.extract && data.type !== 'disambiguation') return data
  }
  const searchRes = await fetch(`https://es.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=3&format=json`, { headers, timeout: 15000 })
  if (!searchRes.ok) return null
  const searchData = await searchRes.json()
  const titles = Array.isArray(searchData?.[1]) ? searchData[1] : []
  for (const title of titles) {
    const sumRes = await fetch(`https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, { headers, timeout: 15000 })
    if (!sumRes.ok) continue
    const data = await sumRes.json()
    if (data?.title && data?.extract && data.type !== 'disambiguation') return data
  }
  return null
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!global.db.data.chats[m.chat].fAjustes && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ herramientas ]* estan desactivados...` }, { quoted: m })
  }

  if (!text) {
    return conn.sendMessage(m.chat, { text: `ᗢ Proporcione el nombre de un pais.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* Argentina` }, { quoted: m })
  }

  try {
    await m.react('⏰')
    const data = await fetchWikiSummary(text.trim())
    if (!data) {
      return conn.sendMessage(m.chat, { text: `📍 No se encontró información para el país *${text}*.` }, { quoted: m })
    }

    const park = `〆  C O U N T R Y  :  D A T A

\t𝇈 📍 \`\`\`Informacion del país.\`\`\`

\t⧆ *Nombre* ╮ 
> ${data.title}

\t⧆ *Resumen* ╮ 
> ${data.description || 'País'}

\t\t📍 *Descripción:*
\t» ${data.extract}`

    const img = data.thumbnail?.source || data.originalimage?.source || global.gokuImg
    await conn.sendMessage(m.chat, { image: { url: img }, caption: park }, { quoted: m })
    await m.react('✅')
  } catch (e) {
    await conn.sendMessage(m.chat, { text: `📍 ${e?.message || e}` }, { quoted: m })
    await m.react('📍')
  }
}

handler.command = ['pais', 'flag']
export default handler
