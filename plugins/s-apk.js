import { search, download } from 'aptoide-scraper'
var handler = async (m, { conn, usedPrefix, command, text }) => {
if (!global.db.data.chats[m.chat].fSearch && m.isGroup) {
return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ búsquedas ]* estan desactivados...` }, { quoted: m })
}

if (!text) return conn.sendMessage(m.chat, { text: `ᗢ Proporcione el nombre de una aplicación.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* WhatsApp` }, { quoted: m })
try {
await m.react("⏰")
let searchA = await search(text)
if (!searchA?.length) return conn.sendMessage(m.chat, { text: `No se encontraron resultados para *${text}*.` }, { quoted: m })
let data5 = await download(searchA[0].id)
let apkResultado = `· ┄ · ⊸ 𔓕 *Apk  :  Search*

\t＃ *Titulo* : ${data5.name}
\t＃ *Publicado* : ${data5.lastup}
\t＃ *Peso* : ${data5.size}
\t＃ *Paquete* : ${data5.package}

> ${textbot}`
try {
if (data5.icon) {
await conn.sendMessage(m.chat, { image: { url: data5.icon }, caption: apkResultado }, { quoted: m })
} else {
await conn.sendMessage(m.chat, { text: apkResultado }, { quoted: m })
}
} catch {
await conn.sendMessage(m.chat, { text: apkResultado }, { quoted: m })
}
if (data5.size.includes('GB') || data5.size.replace(' MB', '') > 999) {
await m.react("💾")
return await conn.sendMessage(m.chat, { text: `📍  El archivo es demasiado pesado para descargar.\n- El limite maximo de descarga es de 999MB.` }, { quoted: m })
}
await conn.sendMessage(m.chat, { document: { url: data5.dllink }, mimetype: 'application/vnd.android.package-archive', fileName: data5.name + '.apk', caption: null }, { quoted: m })
await m.react("✅")
} catch (error) {
await conn.sendMessage(m.chat, { text: `${error.message}` }, { quoted: m })
}}
handler.command = ['apk', 'app']
export default handler

