import { readdirSync, readFileSync, existsSync, statSync } from 'fs'
import path from 'path'

const ROOT_DIR = path.resolve('.')
const BLOCKED = new Set(['.git', '.env', 'Sessions', 'node_modules'])

const handler = async (m, { conn, text, usedPrefix, command, isROwner }) => {
  if (!global.db.data.chats[m.chat].fOwners && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ owners ]* estan desactivados...` }, { quoted: m })
  }
  if (!isROwner) return

  try {
    if (!text) {
      const folders = ['plugins', 'database', 'lib', 'src'].filter((folder) => existsSync('./' + folder))
      let message = `📍  *[ ARCHIVO ]*\n\n`
      folders.forEach((folder) => {
        const files = readdirSync('./' + folder, { withFileTypes: true })
          .filter((file) => file.isFile())
          .map((file) => `⧡ ${file.name}`)
          .join('\n')
        message += `*${folder}/:*\n${files || '```No files found.```'}\n\n`
      })
      return conn.sendMessage(m.chat, { text: `${message}ᗢ Proporciona la ruta para ver un archivo.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* lib/store.js` }, { quoted: m })
    }

    const resolved = path.resolve(ROOT_DIR, text.trim())
    const rel = path.relative(ROOT_DIR, resolved)
    if (rel.startsWith('..') || path.isAbsolute(rel) || rel.split(path.sep).some((s) => BLOCKED.has(s))) {
      return conn.sendMessage(m.chat, { text: '📍  Acceso denegado: ruta fuera del proyecto o protegida.' }, { quoted: m })
    }

    if (!existsSync(resolved) || !statSync(resolved).isFile()) {
      return conn.sendMessage(m.chat, { text: `Not present = \`\`\`${rel}\`\`\`` }, { quoted: m })
    }

    const content = readFileSync(resolved, 'utf8')
    const contenido = `📍  *[ ARCHIVO ]*\n- ${rel}\n\n\`\`\`${content.substring(0, 9000)}\`\`\``
    await conn.sendMessage(m.chat, { text: contenido }, { quoted: m })
  } catch (error) {
    await conn.sendMessage(m.chat, { text: `${error.message}` }, { quoted: m })
  }
}

handler.command = ['wx-']
handler.rowner = true
export default handler
