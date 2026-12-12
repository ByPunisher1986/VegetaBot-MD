import { join } from 'path'
import { existsSync, readdirSync, statSync, unlinkSync } from 'fs'

const handler = async (m, { conn, __dirname }) => {
  if (!global.db.data.chats[m.chat].fOwners && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ owners ]* estan desactivados...` }, { quoted: m })
  }

  const localTmp = join(__dirname, '../tmp')
  let removed = 0
  if (existsSync(localTmp)) {
    for (const file of readdirSync(localTmp)) {
      if (file === 'goku.php' || file.startsWith('.')) continue
      const fullPath = join(localTmp, file)
      try {
        if (statSync(fullPath).isFile()) {
          unlinkSync(fullPath)
          removed++
        }
      } catch {}
    }
  }
  await conn.sendMessage(m.chat, { text: `Limpieza de la carpeta tmp realizada (${removed} archivos eliminados)...` }, { quoted: m })
  await m.react('📍')
}

handler.command = ['tmp_d']
handler.owner = true
export default handler
