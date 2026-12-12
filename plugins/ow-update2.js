import { execFile } from 'child_process'
import util from 'util'

const execFileAsync = util.promisify(execFile)

const handler = async (m, { conn, isROwner }) => {
  if (!isROwner) return
  try {
    await conn.sendMessage(m.chat, { text: 'Iniciando actualización desde el repositorio oficial, espere un momento...' }, { quoted: m })
    await execFileAsync('git', ['fetch', 'origin', 'main'], { timeout: 30000 })
    const { stdout: diffOutput } = await execFileAsync('git', ['diff', '--name-status', 'HEAD..origin/main'], { timeout: 15000 })

    if (!diffOutput.trim()) {
      return conn.sendMessage(m.chat, { text: '📍  El proyecto ya cuenta con su versión más reciente.' }, { quoted: m })
    }

    await execFileAsync('git', ['pull', '--ff-only', 'origin', 'main'], { timeout: 30000 })

    const resumen = diffOutput
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((linea) => {
        const [status, ...rest] = linea.split(/\s+/)
        const file = rest.join(' ')
        if (status === 'A') return `⧉ *Nuevo archivo:* ${file}`
        if (status === 'M') return `⫹⫺ *Modificado:* ${file}`
        if (status === 'D') return `✖ *Eliminado:* ${file}`
        return `⎙ ${linea.trim()}`
      })
      .join('\n')

    const infoActual = `·─┄ · ✦ *Update : Server* ✦ ·\n> Se ha actualizado el repositorio con éxito.\n\n${resumen}`.trim()
    await m.reply(infoActual)
  } catch (e) {
    console.error(e)
    await conn.sendMessage(m.chat, { text: `*[ 📍 ]*  ERROR_COMMAND = ${e.message}` }, { quoted: m })
  }
}

handler.help = ['update2']
handler.tags = ['tools']
handler.command = ['fix2']
handler.rowner = true

export default handler
