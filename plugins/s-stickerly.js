import axios from 'axios'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!global.db.data.chats[m.chat]?.fSearch && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ búsquedas ]* estan desactivados...` }, { quoted: m })
  }

  if (!text) {
    return conn.sendMessage(m.chat, { text: `ᗢ Proporcione una busqueda para Sticker.Ly\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* Goku` }, { quoted: m })
  }

  await m.react('⏰')
  try {
    const { data } = await axios.post(
      'https://api.sticker.ly/v4/stickerPack/smartSearch',
      {
        keyword: text,
        enabledKeywordSearch: true,
        filter: {
          extendSearchResult: false,
          sortBy: 'RECOMMENDED',
          languages: ['ALL'],
          minStickerCount: 5,
          searchBy: 'ALL',
          stickerType: 'ALL',
        },
      },
      {
        headers: {
          'User-Agent': 'androidapp.stickerly/3.17.0 (Redmi Note 8; U; Android 11; es-ES; es;)',
          'Content-Type': 'application/json',
        },
        timeout: 12000,
      }
    )

    const packs = (data?.result?.stickerPacks || []).slice(0, 8)
    if (!packs.length) {
      return conn.sendMessage(m.chat, { text: `No se han encontrado paquetes en Sticker.Ly para *${text}*.` }, { quoted: m })
    }

    let msgText = `· ┄ · ⊸ 𔓕 *Sticker.Ly : Search*\n\n\t＃ *Búsqueda* : ${text}\n\t＃ *Resultados* : *${packs.length}* packs\n\n`
    packs.forEach((p, idx) => {
      const code = p.packId || ''
      const url = code ? `https://sticker.ly/s/${code}` : (p.shareUrl || '')
      const count = Array.isArray(p.resourceFiles) ? p.resourceFiles.length : (p.stickerCount || '?')
      msgText += `*${idx + 1}. ${p.name || 'Sin nombre'}*\n`
      msgText += `⧡ *Autor* : ${p.authorName || 'Desconocido'} | *Stickers* : ${count}\n`
      if (url) msgText += `⧡ *Descargar* : \`${usedPrefix}sly ${url}\`\n\n`
    })
    msgText += `> ${global.textbot || ''}`

    const first = packs[0]
    const previewFile = first?.resourceFiles?.[first?.trayIndex || 0] || first?.resourceFiles?.[0]
    const previewUrl = first?.resourceUrlPrefix && previewFile ? `${first.resourceUrlPrefix}${previewFile}` : null

    if (previewUrl) {
      try {
        await conn.sendMessage(m.chat, { image: { url: previewUrl }, caption: msgText }, { quoted: m })
        await m.react('✅')
        return
      } catch {}
    }

    await conn.sendMessage(m.chat, { text: msgText }, { quoted: m })
    await m.react('✅')
  } catch (e) {
    await conn.sendMessage(m.chat, { text: `📍 ${e?.message || e}` }, { quoted: m })
  }
}

handler.command = ['slys']
export default handler
