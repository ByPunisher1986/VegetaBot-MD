import ws from "ws"

const handler = async (m, { conn, command, usedPrefix, participants }) => {
try {
const activeConns = Array.isArray(global.conns) ? global.conns : []
const users = [global.conn.user.jid, ...new Set(activeConns.filter((c) => c?.user && c.ws?.socket && c.ws.socket.readyState !== ws.CLOSED).map((c) => c.user.jid))]
function convertirMsADiasHorasMinutosSegundos(ms) {
const segundos = Math.floor(ms / 1000)
const minutos = Math.floor(segundos / 60)
const horas = Math.floor(minutos / 60)
const días = Math.floor(horas / 24)
const segRest = segundos % 60
const minRest = minutos % 60
const horasRest = horas % 24
let resultado = ""
if (días) resultado += `${días} días, `
if (horasRest) resultado += `${horasRest} horas, `
if (minRest) resultado += `${minRest} minutos, `
if (segRest) resultado += `${segRest} segundos`
return resultado.trim()
}
const matchesParticipant = (jid) => {
  const num = String(jid || '').split('@')[0].replace(/[^0-9]/g, '')
  return (participants || []).some((p) =>
    [p.id, p.lid, p.phoneNumber, p.jid].filter(Boolean).some((v) => v === jid || (num && String(v).split('@')[0].replace(/[^0-9]/g, '') === num))
  )
}
let groupBots = users.filter((bot) => matchesParticipant(bot))
if (matchesParticipant(global.conn.user.jid) && !groupBots.includes(global.conn.user.jid)) { groupBots.push(global.conn.user.jid) }
const botsGroup = groupBots.length > 0 ? groupBots.map((bot) => {
const isMainBot = bot === global.conn.user.jid
const v = activeConns.find((c) => c?.user?.jid === bot)
const uptime = isMainBot ? convertirMsADiasHorasMinutosSegundos(Date.now() - (global.conn.uptime || Date.now())) : v?.uptime ? convertirMsADiasHorasMinutosSegundos(Date.now() - v.uptime) : "Activo desde ahora"
const mention = bot.replace(/[^0-9]/g, '')
return `🜲 *Servidor:* @${mention || "Undefined."}
⫹⫺ *Estado:* ${isMainBot ? 'Principal.' : 'New-Server.'}
ⴵ *Actividad:* ${uptime}`}).join("\n\n") : `📍  No hay servidores activos en este momento.\n- Vuelva mas tarde para comprobar.`
const message = `
╭──• · ✦ \`Servers : Bot\` ✦ · · ·
│⊹ ✎ *Principal:* 1 (@${botname})
│⊹ ✎ *Servidores:* ${users.length - 1} en total.
│⊹ ✎ *Chat:* ${groupBots.length + " servidores en este chat." || "Chat sin servidores."}
╰──────────────• · · ·
 
${botsGroup}`
const mentionList = groupBots.map(bot => bot.endsWith("@s.whatsapp.net") ? bot : `${bot}@s.whatsapp.net`)
if (global.rcanal?.contextInfo) global.rcanal.contextInfo.mentionedJid = mentionList
await conn.sendMessage(m.chat, { text: message, mentions: mentionList }, { quoted: m })
} catch (error) {
await conn.sendMessage(m.chat, { text: `${error.message}` }, { quoted: m })
}}

handler.command = ["servers", "sockets", "servidores"]

export default handler
 
