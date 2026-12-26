const handler = async (m, { conn }) => {
const owners = (global.owner || []).map(v => Array.isArray(v) ? v[0] : v).filter(Boolean)
const list = owners.length ? owners.map(n => `• wa.me/${String(n).replace(/[^0-9]/g, '')}`).join('\n') : 'No configurado.'
const xd = `🐲 *${global.botname || 'VegetaBot'} — Propietario(s)*\n\n${list}\n\n> ${global.textbot || ''}`
await conn.sendMessage(m.chat, { text: xd }, { quoted: m })
};

handler.command = ['creador', 'creator'];
export default handler;