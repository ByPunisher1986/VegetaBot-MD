
const palabras = ["gato", "perro", "pájaro", "elefante", "tigre", "ballena", "mariposa", "tortuga", "conejo", "rana", "pulpo", "ardilla", "jirafa", "cocodrilo", "pingüino", "delfín", "serpiente", "hámster", "mosquito", "abeja", "Porno", "negro", "television", "computadora", "botsito", "reggaeton", "economía", "electrónica", "facebook", "WhatsApp", "Instagram", "tiktok", "milanesa", "presidente", "bot", "películas", 
]

const intentosMaximos = 6
const gam = new Map()

function elegirPalabraAleatoria() {
return palabras[Math.floor(Math.random() * palabras.length)]
}

function ocultarPalabra(palabra, letrasAdivinadas) {
let palabraOculta = "";
for (const letra of palabra) {
if (letrasAdivinadas.includes(letra)) {
palabraOculta += letra + " "; 
} else {
palabraOculta += "_ "; 
}
}
return palabraOculta.trim(); 
}


function mostrarAhorcado(intentos) {
const dibujo = [
" ____",
" |  |",
intentos < 6 ? " | O" : " |",
intentos < 5 ? " | /" : intentos < 4 ? " | / " : intentos < 3 ? " | / \\" : intentos < 2 ? " | / \\" : " |",
intentos < 2 ? "_|_" : " |",
]
return dibujo.slice(0, intentosMaximos - intentos).join("\n")
}

function juegoTerminado(sender, mensaje, palabra, letrasAdivinadas, intentos) {
if (intentos === 0) {
gam.delete(sender);
return `${mostrarAhorcado(intentos)}\n\n📍  Has perdido, la palabra correcta era *[ ${palabra} ]*.`;
} else if (!mensaje.includes("_")) {
let expGanada = Math.floor(Math.random() * 300); //fáciles
let monGanada = Math.floor(Math.random() * 300); //fáciles
if (palabra.length >= 8) {
expGanada = Math.floor(Math.random() * 3500); //difíciles
monGanada = Math.floor(Math.random() * 3500); //difíciles
}
if (!global.db.data.users[sender]) global.db.data.users[sender] = {}
global.db.data.users[sender].toruexp = (Number(global.db.data.users[sender].toruexp) || 0) + expGanada;
global.db.data.users[sender].torucoin = (Number(global.db.data.users[sender].torucoin) || 0) + monGanada;
gam.delete(sender);
return `🎉  ¡Has ganado!\n- La palabra correcta era *[ ${palabra} ]*.\n\n> *Ganancias:*\n${global.toem || '🐉'} *${global.currency || 'Coins'}* : +${monGanada}\n${global.toem2 || '🔖'} *${global.currency2 || 'Exp'}* : +${expGanada}`;
} else {
return `${mostrarAhorcado(intentos)}\n\n${mensaje}`;
}
}

let handler = async (m, { conn }) => {
if (gam.has(m.sender)) {
return conn.sendMessage(m.chat, { text: `📍  Tienes un juego ya iniciado.\n- Terminalo para otra partida...` }, { quoted: m })
}
let palabra = elegirPalabraAleatoria().toLowerCase()
let letrasAdivinadas = []
let intentos = intentosMaximos
let mensaje = ocultarPalabra(palabra, letrasAdivinadas)
gam.set(m.sender, { palabra, letrasAdivinadas, intentos })
let text = `[ ❔ ]  Adivina la siguiente palabra:\n\n> *Palabra:*\n${mensaje}\n\n• *Intentos* : ${intentos}`
await conn.sendMessage(m.chat, { text: text }, { quoted: m })
}

handler.before = async (m, { conn }) => {
if (!m.text || m.fromMe) return
let juego = gam.get(m.sender)
if (!juego) return
let { palabra, letrasAdivinadas, intentos } = juego
const txt = m.text.trim()
if (txt.length === 1 && /^[a-zA-ZáéíóúüñÁÉÍÓÚÜÑ]$/.test(txt)) {
let letra = txt.toLowerCase()
if (!letrasAdivinadas.includes(letra)) {
letrasAdivinadas.push(letra)
if (!palabra.includes(letra)) {
intentos--
}
}
let mensaje = ocultarPalabra(palabra, letrasAdivinadas)
let respuesta = juegoTerminado(m.sender, mensaje, palabra, letrasAdivinadas, intentos)
if (respuesta.includes("Has perdido") || respuesta.includes("¡Has ganado!")) {
await conn.sendMessage(m.chat, { text: respuesta }, { quoted: m })
} else {
gam.set(m.sender, { palabra, letrasAdivinadas, intentos })
await conn.sendMessage(m.chat, { text: respuesta + `\n\n• *Intentos* : ${intentos}` }, { quoted: m })
}
return true
}
}


handler.command = ['ahorcado']
handler.group = true

export default handler
