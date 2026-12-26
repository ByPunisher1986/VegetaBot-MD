import axios from 'axios'
import * as cheerio from 'cheerio'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

let handler = async (m, { text, conn, command, usedPrefix }) => {
  if (!global.db.data.chats[m.chat]?.fSearch && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ búsquedas ]* estan desactivados...` }, { quoted: m })
  }

  if (!text) {
    return conn.sendMessage(m.chat, { text: `ᗢ Proporcione una busqueda de alguna aplicación.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* Termux` }, { quoted: m })
  }

  try {
    await m.react('⏰')
    const { data: html } = await axios.get('https://search.f-droid.org/', {
      params: { q: text, lang: 'es' },
      headers: { 'User-Agent': UA },
      timeout: 12000,
    })

    const $ = cheerio.load(html)
    const apps = []
    $('a.package-header').each((_, el) => {
      const link = $(el).attr('href') || ''
      const name = $(el).find('.package-name').text().trim()
      const summary = $(el).find('.package-summary').text().trim()
      const license = $(el).find('.package-license').text().trim() || 'Open Source'
      if (name && link) {
        apps.push({
          name,
          summary: summary || 'Sin descripción',
          license,
          link: link.startsWith('http') ? link : `https://f-droid.org${link}`,
        })
      }
    })

    if (!apps.length) {
      return conn.sendMessage(m.chat, { text: `No se han encontrado resultados en F-Droid.` }, { quoted: m })
    }

    const top = apps.slice(0, 8)
    const encabezado = `· ┄ · ⊸ 𔓕 *F-Droid : Search*\n\n\t＃ *Búsqueda* : ${text}\n\t＃ *Resultados* : *${top.length}* apps\n\t＃ *Fuente* : F-Droid\n\n`
    const listado = top.map((v, i) => `*${i + 1}. ${v.name}*\n⧡ *Licencia* : ${v.license}\n⧡ *Descripción* : ${v.summary}\n⧡ *Enlace* : ${v.link}`).join('\n\n')
    await conn.sendMessage(m.chat, { text: `${encabezado}${listado}\n\n> ${global.textbot || ''}` }, { quoted: m })
    await m.react('✅')
  } catch (e) {
    await conn.sendMessage(m.chat, { text: `📍 ${e?.message || e}` }, { quoted: m })
  }
}

handler.command = ['fds', 'fdroids']
export default handler
