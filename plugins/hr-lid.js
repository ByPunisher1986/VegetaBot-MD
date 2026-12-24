let handler = async function (m, { conn, participants, groupMetadata }) {
if (!global.db.data.chats[m.chat].fAjustes && m.isGroup) {
return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ herramientas ]* estan desactivados...` }, { quoted: m })
}

const participantList = groupMetadata?.participants || []
const mentionedJid = await m.mentionedJid
const userId = mentionedJid.length > 0 ? mentionedJid[0] : (m.quoted ? await m.quoted.sender : m.sender)
const userNum = String(userId || '').split('@')[0]
const participant = participantList.find((p) =>
  p.id === userId ||
  p.lid === userId ||
  p.phoneNumber === userId ||
  p.jid === userId ||
  (userNum && [p.id, p.lid, p.phoneNumber, p.jid].some((v) => String(v || '').split('@')[0] === userNum))
)
if (participant) {
const lidVal = participant.lid || (String(participant.id || '').endsWith('@lid') ? participant.id : 'No disponible')
await conn.sendMessage(m.chat, { text: `ᗢ Usuario : @${userNum}\n⚶ Lid : ${lidVal}`, mentions: [userId] }, { quoted: m })
} else {
await conn.sendMessage(m.chat, { text: `ᗢ Usuario : @${userNum}\n⚶ Lid : ${String(userId).endsWith('@lid') ? userId : 'No disponible'}`, mentions: [userId] }, { quoted: m })
}}

handler.command = ['lid', 'mylid']

export default handler
