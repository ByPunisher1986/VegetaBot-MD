let handler = async (m, { conn }) => {
const anuncios = global.anuncios || '📍 No hay anuncios registrados aún.'
await conn.sendMessage(m.chat, { text: `〩 *ANUNCIOS*\n\n${anuncios}\n\n> ${global.textbot || ''}` }, { quoted: m })
}
handler.command = ['anuncios', 'ads']
export default handler
