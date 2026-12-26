import { sticker } from '../lib/sticker.js'
import fetch from 'node-fetch'

const stickerUrlCache = new Map()
async function pickWorkingUrl(list) {
  const candidates = [...list].sort(() => Math.random() - 0.5)
  for (const url of candidates.slice(0, 3)) {
    if (stickerUrlCache.has(url)) {
      if (stickerUrlCache.get(url)) return url
      continue
    }
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 4000)
    try {
      const res = await fetch(url, { method: 'HEAD', signal: ctrl.signal })
      stickerUrlCache.set(url, res.ok)
      if (res.ok) return url
    } catch {
      stickerUrlCache.set(url, false)
    } finally {
      clearTimeout(t)
    }
  }
  return null
}

async function sendAutoSticker(conn, m, list, nombre, nombre2) {
  try {
    const url = await pickWorkingUrl(list)
    if (!url) return
    const stiker = await sticker(null, url, nombre, nombre2)
    await delay(2000)
    if (stiker) await conn.sendMessage(m.chat, { sticker: stiker }, { quoted: m })
  } catch {}
}

let handler = async (m, {conn}) => {

if (global.db.data.chats[m.chat]?.fAutoStick) {
let nombre = global.packsticker || "𝐆𝐨𝐤𝐮𝐁𝐨𝐭"
let nombre2 = global.packsticker2 || "𝐁𝐲 𝐉𝐮𝐚𝐧𝟏𝟗𝟖𝟔"

const triggers = [
  [/^hola|👋|👋🏼|👋🏽|👋🏾|👋🏿$/i, hola],
  [/^alegre|😊|😀$/i, alegre],
  [/^amor|🥰|😍|🫶|❤️|😚$/i, amor],
  [/^baile$/i, baile],
  [/^comida|voy a comer|estoy comiendo|comiendo|🥝|🥑|🥔|🥞|🥖|🥐|🍥|🥮|🍩|🥧|🍛|🍪|🎂|🍰|🧁$/i, comida],
  [/^enfadado|😠|😤|😡$/i, enfadado],
  [/^guantazo$/i, guantazo],
  [/^llorar|😭|😥|😢$/i, llorar],
  [/^miedo|😱$/i, miedo],
  [/^mondongo$/i, mondongo],
  [/^ok|👍|🆗|👌$/i, ok],
  [/^papus$/i, papus],
  [/^payaso$/i, payaso],
  [/^pelea|🤜|🤛$/i, pelea],
  [/^🤔|pienso$/i, pienso],
  [/^risa|🤣|😂|😄|😁|😊$/i, risa],
  [/^triste|☹️|🙁$/i, triste],
  [/^vacilon$/i, vacilon],
]

for (const [rx, list] of triggers) {
  if (rx.test(m.text)) {
    await sendAutoSticker(conn, m, list, nombre, nombre2)
    break
  }
}
}}
handler.customPrefix = /^(?:hola|👋|👋🏼|👋🏽|👋🏾|👋🏿|pelea|🤜|🤛|comida|voy a comer|estoy comiendo|comiendo|🥝|🥑|🥔|🥞|🥖|🥐|🍥|🥮|🍩|🥧|🍛|🍪|🎂|🍰|🧁|enfadado|😡|😠|😤|😭|😥|😢|😱|👍|🆗|👌|alegre|😊|😀|guantazo|amor|🥰|😍|🫶|❤️|😚|baile|llorar|miedo|ok|papus|payaso|pienso|🤔|risa|🤣|😂|😄|😁|triste|☹️|🙁|vacilon|mondongo)$/i
handler.command = new RegExp()
export default handler

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

//Agrega mas consonantes y define su argumento.
//Constante hola

//copiar
const alegre = [
'https://od.lk/s/NTZfNTM1OTAyNDNf/Alegre%2001.png',
'https://od.lk/s/NTZfNTM1OTc5OTVf/alegre%2002.png',
'https://od.lk/s/NTZfMjU0NTgxMjdf/alegre%2003.png',
'https://od.lk/s/NTZfMjU0NTgxMjdf/alegre%2003.png',
'https://od.lk/s/NTZfMjU0NTc1NDlf/alegre%2004.png',
'https://od.lk/s/NTZfMjU0NTgxNTVf/alegre%2005.png',
'https://od.lk/s/NTZfMjU0NTc1NTFf/alegre%2006.jpg',
'https://od.lk/s/NTZfMjU0NTc1NTJf/alegre%2007.jpg',
'https://od.lk/s/NTZfMjU0NTgxMjFf/alegre%2008.png',
'https://od.lk/s/NTZfMjU0NTc1NTRf/Alegre%2009.png',
'https://od.lk/s/NTZfMjU0NTgxMjJf/alegre%2010.png',
'https://od.lk/s/NTZfMjU0NTgxMjlf/alegre%2011.png',
'https://od.lk/s/NTZfMjU0NTgxMzBf/alegre%2012.png',
'https://od.lk/s/NTZfMjU0NTgxMzFf/alegre%2013.png',
'https://od.lk/s/NTZfMjU0NTgxMzJf/alegre%2014.png',
'https://od.lk/s/NTZfMjU0NTgxMzNf/alegre%2015.png',
'https://od.lk/s/NTZfMjU0NTgxMzRf/alegre%2016.png',
'https://od.lk/s/NTZfMjU0NTgxMzVf/alegre%2017.png',
'https://od.lk/s/NTZfMjU0NTgxMzZf/alegre%2018.png',
'https://od.lk/s/NTZfMjU0NTgxMzdf/alegre%2019.png',
'https://od.lk/s/NTZfMjU0NTgxMzhf/alegre%2020.png'
]

const amor = [
'https://od.lk/s/NTZfMjczNDA0ODdf/amor%2001.jpg',
'https://od.lk/s/NTZfMjczNDA0ODhf/amor%2002.jpg',
'https://od.lk/s/NTZfMjczNDA0ODlf/amor%2003.jpg'
]

const baile = [
'https://od.lk/s/NTZfMjUwNjcxMjdf/Baile%201.gif',
'https://od.lk/s/NTZfMjUwNjcxMTlf/Baile%202.gif',
'https://od.lk/s/NTZfMjUwNjcxMjBf/Baile%203.gif'
]

const comida = [
'https://od.lk/s/NTZfNDc4MDUwNTVf/Comida%2001.gif',
'https://od.lk/s/NTZfNDc4MDQ3MTlf/Comida%2002.gif',
'https://od.lk/s/NTZfNDc4MDQ3MjBf/Comida%2003.gif',
'https://od.lk/s/NTZfNDc4MDQ3MjFf/Comida%2004.gif',
'https://od.lk/s/NTZfNDc4MTAyNzBf/Comida%2005.gif',
'https://od.lk/s/NTZfNDc4MDUwNTdf/Comida%2006.gif',
'https://od.lk/s/NTZfNDc4MDUwNTlf/Comida%2007.gif'
]

const enfadado = [
'https://od.lk/s/NTZfMjUwOTU1MDlf/enfadado%2001.png',
'https://od.lk/s/NTZfNDc3NTE0NjNf/enfadado%2002.jpg',
'https://od.lk/s/NTZfMjUwOTU1MTJf/enfadado%2003.jpeg'
]

const guantazo = [
'https://od.lk/s/NTZfMjUwMDMwNzJf/Bofetada%201.gif',
'https://od.lk/s/NTZfMjUwNjcwMTNf/Bofetada%202.jpg',
'https://od.lk/s/NTZfNDc3NDU3ODRf/Bofetada%209.gif'
]

const hola = [
'https://od.lk/s/NTZfMjUwMDI3OTlf/hola%2001.png',
'https://od.lk/s/NTZfMjUwMDI4MDdf/hola%2002.png',
'https://od.lk/s/NTZfMjUwMDI4NTdf/hola%2003.png'
]

const llorar = [
'https://od.lk/s/NTZfMjU5MzkxNjJf/llorar%2001.gif',
'https://od.lk/s/NTZfMjU5MzkxNjNf/llorar%2002.jpg',
'https://od.lk/s/NTZfMjU5MzkxNjRf/llorar%2003.gif',
'https://od.lk/s/NTZfMjU5MzkxNjVf/llorar%2004.gif',
'https://od.lk/s/NTZfMjU5MzkxNjZf/llorar%2005.jpg',
'https://od.lk/s/NTZfMjU5MzkxNjhf/llorar%2006.jpg',
'https://od.lk/s/NTZfMjU5MzkxNjdf/llorar%2007.jpg',
'https://od.lk/s/NTZfMjU5MzkxOTlf/llorar%2008.jpg',
'https://od.lk/s/NTZfMjU5MzkyMjVf/llorar%2009.jpg'
]

const miedo = [
'https://od.lk/s/NTZfMjUwOTU1MjBf/miedo%2001.gif',
'https://od.lk/s/NTZfMjUwOTU1MjFf/miedo%2002.jpg',
'https://od.lk/s/NTZfMjUwOTU1MjJf/miedo%2003.jpeg'
]

const mondongo = [
'https://od.lk/s/NTZfNTUzMjA3Mzdf/Mondongo%2001.jpg',
'https://od.lk/s/NTZfNTUzMjA3MzZf/Mondongo%2002.jpg',
'https://od.lk/s/NTZfNTUzMjA3Mzdf/Mondongo%2001.jpg'
]

const ok = [
'https://od.lk/s/NTZfNTM1NjMyMDdf/ok%2001.png',
'https://od.lk/s/NTZfNTM1NTkyMjFf/ok%2002.png',
'https://od.lk/s/NTZfMjU0NDU5Njlf/ok%2003.png'
]

const papus = [
'https://od.lk/s/NTZfMjU3NjgzMTZf/Papus%2001.png',
'https://od.lk/s/NTZfMjU3NjgzMTdf/Papus%2002.png',
'https://od.lk/s/NTZfMjU3NjgzMThf/Papus%2003.png'
]

const payaso = [
'https://od.lk/s/NTZfMjczMzcxMjFf/pagado%2001.jpg',
'https://od.lk/s/NTZfMjczMzcxMjJf/payaso%2002.png',
'https://od.lk/s/NTZfMjczMzcxMjNf/payaso%2003.png',
'https://od.lk/s/NTZfMjczMzcxMjRf/payaso%2004.png'
]

const pelea = [
'https://od.lk/s/NTZfNDc4ODc1NDJf/Pelea%2001.gif',
'https://od.lk/s/NTZfNDc4ODc1NDNf/Pelea%2002.gif',
'https://od.lk/s/NTZfNDc4ODc1NDRf/Pelea%2003.gif',
'https://od.lk/s/NTZfNDc4ODc1NDVf/Pelea%2004.gif',
'https://od.lk/s/NTZfNDc4ODc1NDZf/Pelea%2005.gif'
]

const pienso = [
'https://od.lk/s/NTZfMjczMjc2NzRf/pienso%2001.jpg',
'https://od.lk/s/NTZfMjczMjc3MzJf/pienso%2002.gif',
'https://od.lk/s/NTZfMjczMjc3MzNf/pienso%2003.jpg',
'https://od.lk/s/NTZfMjczMjc3MzRf/pienso%2004.jpg'
]

const risa = [
'https://od.lk/s/NTZfMjk5NDAyNzNf/risa%2001.jpg',
'https://od.lk/s/NTZfMjk5NDAyNzRf/risa%2002.jpg',
'https://od.lk/s/NTZfMjk5NDAyNDVf/risa%2003.jpg',
'https://od.lk/s/NTZfMjk5NDAyNDdf/risa%2004.jpg'
]

const triste = [
'https://od.lk/s/NTZfMjUzNTg1ODhf/triste%2001.jpg',
'https://od.lk/s/NTZfMjU3Nzk1NThf/triste%2002.jpeg',
'https://od.lk/s/NTZfMjU3Nzk1NTlf/triste%2003.jpg',
'https://od.lk/s/NTZfMjU3Nzk1NjBf/triste%2004.png',
'https://od.lk/s/NTZfMjU3Nzk1NjFf/triste%2005.jpg',
'https://od.lk/s/NTZfMjU3Nzk1NjJf/triste%2006.png',
'https://od.lk/s/NTZfMjU3Nzk1NjNf/triste%2007.png',
'https://od.lk/s/NTZfMjU3Nzk1NjRf/triste%2008.jpg',
'https://od.lk/s/NTZfMjU3Nzk1NjVf/triste%2009.jpg',
'https://od.lk/s/NTZfMjU3Nzk1NjZf/triste%2010.jpg'
]

const vacilon = [
'https://od.lk/s/NTZfMjUwMDY2ODNf/Goku%20vacilon%201.jpg',
'https://od.lk/s/NTZfMjUwMDYzNDBf/Goku%20vacilon%202.png',
'https://od.lk/s/NTZfMjUwMDU3OTNf/Goku%20vacilon%203.jpg',
'https://od.lk/s/NTZfMjUwMDU3OTVf/Goku%20vacil%C3%B3n%204.jpg',
'https://od.lk/s/NTZfMjUwMDU3OThf/Goku%20vacil%C3%B3n%205.jpg',
'https://od.lk/s/NTZfMjUwMDc1MzNf/Goku%20vacilon%206.jpg',
'https://od.lk/s/NTZfMjUwMDc1Mzdf/Goku%20vacilon%207.jpeg',
'https://od.lk/s/NTZfMjUwMDc1NDNf/Goku%20vacilon%208.jpg',
'https://od.lk/s/NTZfMjUwMDU0MTlf/Goku%20vacilon9.jpg',
'https://od.lk/s/NTZfNDc3NTE0NTdf/Goku%20vacilon%2010.png',
'https://od.lk/s/NTZfNDc3NTE0NThf/Goku%20vacilon%2011.png',
'https://od.lk/s/NTZfNDc3NTE0NTlf/Goku%20vacilon%2012.png'
]
 

//Agrega comas cada nuevo url que agregues pero no agregues coma al ultimo url.
