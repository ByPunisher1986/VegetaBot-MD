import db from '../lib/database.js'
const handler = async (m, { conn, text, command, usedPrefix }) => {
if (!global.db.data.chats[m.chat].fGrupos && m.isGroup) {
return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ grupos ]* estan desactivados...` }, { quoted: m })
}

try {
const pp = await conn.profilePictureUrl(m.chat, 'image').catch(() => `${global.toruImg}`)
let mentionedJid = await m.mentionedJid
let who = mentionedJid && mentionedJid.length ? mentionedJid[0] : m.quoted && await m.quoted.sender ? await m.quoted.sender : null
const groupInfo = await conn.groupMetadata(m.chat)
const ownerGroup = groupInfo.owner || m.chat.split`-`[0] + '@s.whatsapp.net'
const ownerNums = (global.owner || []).map((v) => String(Array.isArray(v) ? v[0] : v).replace(/[^0-9]/g, '')).filter(Boolean)
const isBotOwnerTarget = (jid) => ownerNums.includes(String(jid || '').split('@')[0].replace(/[^0-9]/g, ''))
switch (command) {
case 'warn+': {
if (!who || typeof who !== 'string' || !who.includes('@')) {
return conn.sendMessage(m.chat, { text: `ᗢ Mencione a un usuario para darle una advertencia.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* @${m.sender.split`@`[0]}`, mentions: [m.sender] }, { quoted: m })
}
const msgtext = text?.trim() || ''
const partes = msgtext.split(/\s+/)
const tieneMencion = partes.some(part => part.startsWith('@'))
const motivo = tieneMencion ? partes.filter(part => !part.startsWith('@')).join(' ').trim() || 'Sin especificar' : msgtext || 'Sin especificar'
if (who === conn.user.jid) return conn.sendMessage(m.chat, { text: `El comando no funciona con el bot.` }, { quoted: m })
if (who === ownerGroup) return conn.sendMessage(m.chat, { text: `El comando no funciona con el propietario del grupo.` }, { quoted: m })
if (isBotOwnerTarget(who)) return conn.sendMessage(m.chat, { text: `El comando no funciona con el propietario del bot.` }, { quoted: m })
if (!global.db.data.users[who]) global.db.data.users[who] = { warn: 0 }
const targetUser = global.db.data.users[who]
targetUser.warn = (targetUser.warn || 0) + 1
await conn.sendMessage(m.chat, { text: `✓  Se ha dado una advertencia al usuario @${who.split`@`[0]}.\n\n• *Motivo:* ${motivo}\n• Advertencias:* ${targetUser.warn} de 5\n\n📍  Si tiene el limite de 5 advertencias, sera eliminado del grupo.`, mentions: [who] }, { quoted: m })
if (targetUser.warn >= 5) {
targetUser.warn = 0
await conn.sendMessage(m.chat, { text: `✓  Se ha eliminado el usuario, alcanzo el limite de 5 advertencias.` }, { quoted: m })
await conn.groupParticipantsUpdate(m.chat, [who], 'remove')
}
break
}
case 'warn-': {
if (!who) return conn.sendMessage(m.chat, { text: `ᗢ Mencione a un usuario advertido para quitar una advertencia.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* @${m.sender.split`@`[0]}`, mentions: [m.sender] }, { quoted: m })
if (mentionedJid.includes(conn.user.jid)) return
if (!global.db.data.users[who]) global.db.data.users[who] = { warn: 0 }
const targetUser = global.db.data.users[who]
if (!targetUser.warn) return conn.sendMessage(m.chat, { text: `📍  El usuario que has mencionado no tiene ninguna advertencia.` }, { quoted: m })
targetUser.warn -= 1
await conn.sendMessage(m.chat, { text: `✓  Se ha quitado una advertencia de @${who.split`@`[0]} con exito. Ahora tiene ${targetUser.warn} advertencia.`, mentions: [who] }, { quoted: m })
break
}}} catch (error) {
await conn.sendMessage(m.chat, { text: `${error.message}` }, { quoted: m })
}}

handler.command = ['warn+', 'warn-']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler