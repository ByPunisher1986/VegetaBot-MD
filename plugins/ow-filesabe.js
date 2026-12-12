import fs, { unlinkSync, existsSync } from 'fs'
import path from 'path'

const ROOT_DIR = path.resolve('.')
const PLUGINS_DIR = path.resolve('./plugins')
const BLOCKED_SEGMENTS = new Set(['.git', '.env', 'Sessions', 'node_modules'])

function resolveSafePath(baseDir, rawTarget) {
  const cleaned = String(rawTarget || '').trim()
  if (!cleaned || cleaned.includes('\0')) throw new Error('Ruta inválida.')
  const resolved = path.resolve(baseDir, cleaned)
  const rel = path.relative(baseDir, resolved)
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error('Acceso denegado: la ruta sale del directorio permitido.')
  }
  const parts = path.relative(ROOT_DIR, resolved).split(path.sep)
  if (parts.some((seg) => BLOCKED_SEGMENTS.has(seg))) {
    throw new Error('Acceso denegado: directorio o archivo protegido.')
  }
  return resolved
}

const handler = async (m, { conn, text, command, isROwner }) => {
  if (!global.db.data.chats[m.chat].fOwners && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ owners ]* estan desactivados...` }, { quoted: m })
  }

  if (!isROwner) return
  try {
    const ar = Object.keys(global.plugins || {})
    const ar1 = ar.map((v) => v.replace('.js', ''))
    switch (command) {
      case 'gplugin':
      case 'gplug': {
        if (!text) return conn.sendMessage(m.chat, { text: `Ingrese el comando y escriba el nombre del nuevo plugin respondiendo un mensaje programado.` }, { quoted: m })
        if (!m.quoted || !m.quoted.text) return conn.sendMessage(m.chat, { text: `📍  Debe de responder el mensaje con el contenido programado para guardarlo.` }, { quoted: m })
        const safeName = text.trim().replace(/\.js$/i, '')
        if (!/^[a-zA-Z0-9._-]+$/.test(safeName)) throw new Error('Nombre de plugin inválido.')
        const ruta = resolveSafePath(PLUGINS_DIR, `${safeName}.js`)
        await conn.sendMessage(m.chat, { text: `Guardando plugin, espere un momento...` }, { quoted: m })
        fs.writeFileSync(ruta, m.quoted.text)
        await conn.sendMessage(m.chat, { text: `✓  Se ha guardado el plugin en plugins/${safeName}.js` }, { quoted: m })
        break
      }
      case 'file+': {
        if (!text) return conn.sendMessage(m.chat, { text: `Ingrese el comando y escriba la ruta donde se guardará el archivo.\n- Recuerde responder al mensaje con un código específico.` }, { quoted: m })
        if (!m.quoted?.text) return conn.sendMessage(m.chat, { text: `📍  Debe de escribir la ruta de guardado y responder a un mensaje con el programa para guardarlo.` }, { quoted: m })
        const target = text.trim().endsWith('.js') ? text.trim() : `${text.trim()}.js`
        const filePath = resolveSafePath(ROOT_DIR, target)
        await conn.sendMessage(m.chat, { text: `Guardando contenido, espere un momento...` }, { quoted: m })
        fs.writeFileSync(filePath, m.quoted.text)
        await conn.sendMessage(m.chat, { text: `✓  El contenido se ha guardado con éxito.` }, { quoted: m })
        break
      }
      case 'file-': {
        if (!text) return conn.sendMessage(m.chat, { text: `Ingrese el comando más el nombre de la ruta de un archivo para eliminarlo.` }, { quoted: m })
        const filePath = resolveSafePath(ROOT_DIR, text.trim())
        if (!existsSync(filePath) || !fs.statSync(filePath).isFile()) {
          return conn.sendMessage(m.chat, { text: `📍  No se ha encontrado el archivo solicitado.\n- Verifique si está bien escrito y vuelva a intentarlo.` }, { quoted: m })
        }
        await conn.sendMessage(m.chat, { text: `Eliminando *${text.trim()}*, espere un momento...` }, { quoted: m })
        unlinkSync(filePath)
        await conn.sendMessage(m.chat, { text: `✓  El archivo *${text.trim()}* se ha eliminado con éxito.` }, { quoted: m })
        break
      }
      case 'vplug':
      case 'vplugin': {
        if (!text) return conn.sendMessage(m.chat, { text: `Ingrese el comando y escriba el nombre del plugin que desea ver el código.\n\n• Por ejemplo:\n*#${command}* menu` }, { quoted: m })
        if (!ar1.includes(text)) {
          return conn.sendMessage(m.chat, { text: `📍  No se ha encontrado el plugin solicitado.\n- Aquí te dejo una lista de plugins con nombre incluido.\n\n·─┄ · ✦ *Files : Plugins* ✦ ·\n- ${ar1.join('\n- ')}` }, { quoted: m })
        }
        const filePath = resolveSafePath(PLUGINS_DIR, `${text}.js`)
        await conn.sendMessage(m.chat, { text: `Enviando código del plugin, espere un momento...` }, { quoted: m })
        await conn.sendMessage(m.chat, { document: fs.readFileSync(filePath), mimetype: 'application/javascript', fileName: `${text}.js` }, { quoted: m })
        break
      }
    }
  } catch (e) {
    await conn.sendMessage(m.chat, { text: `${e.message}` }, { quoted: m })
  }
}

handler.command = ['gplugin', 'gplug', 'file+', 'file-', 'vplug', 'vplugin']
handler.rowner = true

export default handler
