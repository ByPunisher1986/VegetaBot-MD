import fetch from 'node-fetch'
let handler = async (m, { conn, usedPrefix, command, text, args }) => {
let ch, imagen, xd
if (!text) return conn.sendMessage(m.chat, { text: `ᗢ Proporcione un texto para el canal.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* Hola, este es un nuevo anuncio.` }, { quoted: m })
try {
await m.react("⏰")
ch = global.ch?.ch1 || `120363424098891946@newsletter`
xd = `${text}`
await conn.sendMessage(ch, { text: xd })
await conn.sendMessage(m.chat, { text: `✓ Anuncio enviado al canal.` }, { quoted: m })
await m.react("✅")
} catch (e) {
await conn.sendMessage(m.chat, { text: `${e.message}` }, { quoted: m })
 }
}
handler.command = ["notch"]
handler.owner = true
export default handler
 