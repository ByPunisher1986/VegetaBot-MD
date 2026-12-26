import { areJidsSameUser } from '@whiskeysockets/baileys'

var handler = async (m, { conn, text, participants, args, command, usedPrefix }) => {
if (!global.db.data.chats[m.chat].fGrupos && m.isGroup) {
return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ grupos ]* estan desactivados...` }, { quoted: m })
}

let member = participants.map(u => u.id).filter(Boolean)
const parsedLimit = parseInt(text, 10)
const sum = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, member.length) : member.length
var total = 0
var sider = []
for (let i = 0; i < sum; i++) {
const memId = member[i]
const part = m.isGroup ? participants.find(u => u.id === memId) : null
const isPartAdmin = Boolean(part?.admin || part?.isAdmin || part?.isSuperAdmin)
const dbUser = global.db.data.users[memId]
if ((typeof dbUser === 'undefined' || !dbUser.chat) && !isPartAdmin) {
if (typeof dbUser !== 'undefined') {
if (!dbUser.whitelist) {
total++
sider.push(memId)
}
} else {
total++
sider.push(memId)
}
}
}

switch (command) {

case 'inum': 
if (total == 0) return conn.sendMessage(m.chat, { text: `📍  There are no inactive members in the group.` }, { quoted: m })
let memListos = `· ┄ · ⊸ 𔓕 *Inactive  :  Members*

\t 📍  \`\`\`Se han encontrado usuarios inactivos.\`\`\`

${sider.map(v => '• @' + v.replace(/@.+/, '')).join('\n')}

> Usa *${usedPrefix}dnum* para eliminarlos.`
conn.sendMessage(m.chat, { text: memListos, mentions: sider }, { quoted: m })
break

case 'dnum':  
if (total == 0) return conn.sendMessage(m.chat, { text: `📍  There are no inactive members in the group.` }, { quoted: m })
let eliminadosXd = `· ┄ · ⊸ 𔓕 *Kick  :  Members*

📍 Se eliminaran los siguientes comandos por cada 10 segundos...

${sider.map(v => '• @' + v.replace(/@.+/, '')).join('\n')}

> ${textbot}`
await conn.sendMessage(m.chat, { text: eliminadosXd, mentions: sider }, { quoted: m })
await delay(1 * 10000)
let chat = global.db.data.chats[m.chat]
chat.welcome = false
try {
let users = sider.filter(u => !areJidsSameUser(u, conn.user.id))
for (let user of users)
if (!(participants.find(v => areJidsSameUser(v.id, user)) || { admin: true }).admin)
{
await conn.groupParticipantsUpdate(m.chat, [user], 'remove')
await delay(1 * 10000)
}} finally {
chat.welcome = true
}
break            
}
}

handler.command = ['inum', 'dnum']
handler.group = true
handler.botAdmin = true
handler.admin = true
handler.fail = null

export default handler

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
