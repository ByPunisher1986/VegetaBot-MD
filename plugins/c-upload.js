import { createHash } from 'crypto'
import fetch from 'node-fetch'
import moment from 'moment-timezone'
const handler = async (m, { conn, command, usedPrefix, text }) => {
if (!global.db.data.chats[m.chat].fConvert && m.isGroup) {
return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ convertidor ]* estan desactivados...` }, { quoted: m })
}

try {
let uploadXd = `\t\t【  UPLOAD  :  FILES  】

\t𝇈 \`\`\`📍 Sube archivos multimedia.\`\`\`

\t⧡ *${usedPrefix}turl* (todas las extensiones)
\t⧡ *${usedPrefix}catbox* (todas las extensiones)

> ${textbot}`
await conn.sendMessage(m.chat, { text: uploadXd }, { quoted: m })
} catch (error) {
await conn.sendMessage(m.chat, { text: `${error.message}` }, { quoted: m })
}}

handler.command = ['upload']

export default handler
