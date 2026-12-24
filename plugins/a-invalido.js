export async function before(m, { conn, isROwner, prefix }) {
const activePrefix = prefix instanceof RegExp ? prefix : global.prefix
if (!m.text || !activePrefix.test(m.text)) return
const chat = global.db.data.chats?.[m.chat]
if (chat?.isBanned && !isROwner) return
const execRes = activePrefix.exec(m.text)
const usedPrefix = execRes ? execRes[0] : ''
if (!usedPrefix) return
const command = m.text.slice(usedPrefix.length).trim().split(/\s+/)[0].toLowerCase()
if (!command || command === 'bot') return
const similarity = (a, b) => {
let matches = 0
for (let i = 0; i < Math.min(a.length, b.length); i++) {
if (a[i] === b[i]) matches++
}
return Math.floor((matches / Math.max(a.length, b.length)) * 100)
}
const pluginsList = Object.values(global.plugins).filter((p) => p && !p.disabled && !p.customPrefix)
const allCommands = pluginsList
.flatMap((p) => (Array.isArray(p.command) ? p.command : [p.command]))
.filter((v) => typeof v === 'string')
.map((v) => v.toLowerCase())

const matchedByRegex = pluginsList.some((p) => {
const cmds = Array.isArray(p.command) ? p.command : [p.command]
return cmds.some((c) => c instanceof RegExp && c.test(command))
})

if (allCommands.includes(command) || matchedByRegex) {
let user = global.db.data.users[m.sender]
if (user) {
if (!user.commands) user.commands = 0
user.commands++
}
return
}

const similares = allCommands
.map(cmd => ({ cmd, score: similarity(command, cmd) }))
.filter(o => o.score >= 40)
.sort((a, b) => b.score - a.score)
.slice(0, 3)

let sugerencias = similares.length ? similares.map(s => `>  *${usedPrefix + s.cmd}* con un *${s.score}%* parecido.`).join('\n') : 'Sin resultados'

const texto = `El comando *(${usedPrefix + command})* no existe.
- Use el comando *${usedPrefix}menu* para ver los comandos.

*Similares:*
${sugerencias}`
await conn.sendMessage(m.chat, { text: texto.trim() }, { quoted: m })
 }
