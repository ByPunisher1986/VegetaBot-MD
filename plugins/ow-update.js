import { execFileSync } from 'child_process'

const handler = async (m, { conn, isROwner }) => {
  if (!global.db.data.chats[m.chat].fOwners && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ owners ]* estan desactivados...` }, { quoted: m })
  }

  if (!isROwner) return
  await m.react('⏰')
  try {
    const stdout = execFileSync('git', ['pull'], { cwd: process.cwd(), encoding: 'utf8', timeout: 30000 })
    const messager = stdout.trim() || 'Actualización completada.'
    await conn.sendMessage(m.chat, { text: `\`\`\`${messager}\`\`\`` }, { quoted: m })
  } catch (pullErr) {
    try {
      const status = execFileSync('git', ['status', '--porcelain'], { cwd: process.cwd(), encoding: 'utf8' })
      if (status.length > 0) {
        const conflictedFiles = status
          .split('\n')
          .filter((line) => line.trim() !== '')
          .map((line) => {
            if (
              line.includes('.npm/') ||
              line.includes('.cache/') ||
              line.includes('tmp/') ||
              line.includes('database.json') ||
              line.includes('Sessions/') ||
              line.includes('.env') ||
              line.includes('owners.local.json') ||
              line.includes('npm-debug.log')
            ) {
              return null
            }
            return '*→ ' + line.slice(3) + '*'
          })
          .filter(Boolean)
        if (conflictedFiles.length > 0) {
          return await conn.reply(m.chat, `📍  [ ERROR ]: Hay cambios locales pendientes:\n\n${conflictedFiles.join('\n')}`, m)
        }
      }
      await conn.sendMessage(m.chat, { text: `📍  [ ERROR ]\n•> ${pullErr.message}` }, { quoted: m })
    } catch (error) {
      console.error(error)
      await conn.sendMessage(m.chat, { text: `📍  [ ERROR ]\n•> ${error.message || 'Error desconocido'}` }, { quoted: m })
    }
  }
}

handler.help = ['update']
handler.tags = ['owner']
handler.command = ['update', 'fix', 'actualizar']
handler.rowner = true
export default handler
