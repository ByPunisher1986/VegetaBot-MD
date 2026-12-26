import axios from 'axios'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

async function searchTenorMp4(query) {
  const slug = encodeURIComponent(String(query || 'anime').trim().toLowerCase().replace(/\s+/g, '-'))
  const { data } = await axios.get(`https://tenor.com/search/${slug}-gifs`, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8' },
    timeout: 10000,
  })
  return [...new Set((String(data).match(/https:\/\/media\.tenor\.com\/[^"'\s\\]+\.mp4/g) || []))]
}

let handler = async (m, { conn, command }) => {
  if (!global.db.data.chats[m.chat]?.fReaction && m.isGroup) {
    return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ reaccion ]* estan desactivados...` }, { quoted: m })
  }

  const mentionedJid = (await m.mentionedJid) || []
  const userId = mentionedJid.length > 0 ? mentionedJid[0] : (m.quoted ? await m.quoted.sender : m.sender)
  const fromTag = String(m.sender || '').split('@')[0]
  const whoTag = String(userId || m.sender || '').split('@')[0]
  const sameUser = m.sender === userId

  const reactions = {
    angry: ['está enojado/a!', 'está enojado/a con', 'anime angry'],
    enojado: ['está enojado/a!', 'está enojado/a con', 'anime angry'],
    bath: ['se está bañando!', 'está bañando a', 'anime bath'],
    'bañarse': ['se está bañando!', 'está bañando a', 'anime bath'],
    bite: ['se mordió a sí mismo/a!', 'mordió a', 'anime bite'],
    morder: ['se mordió a sí mismo/a!', 'mordió a', 'anime bite'],
    bleh: ['saca la lengua!', 'le sacó la lengua a', 'anime bleh'],
    lengua: ['saca la lengua!', 'le sacó la lengua a', 'anime bleh'],
    blush: ['se sonrojó!', 'se sonrojó por', 'anime blush'],
    sonrojarse: ['se sonrojó!', 'se sonrojó por', 'anime blush'],
    bored: ['está aburrido/a!', 'está aburrido/a de', 'anime bored'],
    aburrido: ['está aburrido/a!', 'está aburrido/a de', 'anime bored'],
    clap: ['está aplaudiendo!', 'está aplaudiendo por', 'anime clap'],
    aplaudir: ['está aplaudiendo!', 'está aplaudiendo por', 'anime clap'],
    coffee: ['está tomando café!', 'está tomando café con', 'anime coffee'],
    cafe: ['está tomando café!', 'está tomando café con', 'anime coffee'],
    'café': ['está tomando café!', 'está tomando café con', 'anime coffee'],
    cry: ['está llorando!', 'está llorando por', 'anime cry'],
    llorar: ['está llorando!', 'está llorando por', 'anime cry'],
    cuddle: ['se acurrucó consigo mismo/a!', 'se acurrucó con', 'anime cuddle'],
    acurrucarse: ['se acurrucó consigo mismo/a!', 'se acurrucó con', 'anime cuddle'],
    dance: ['está bailando!', 'está bailando con', 'anime dance'],
    bailar: ['está bailando!', 'está bailando con', 'anime dance'],
    drunk: ['está borracho/a!', 'está borracho/a con', 'anime drunk'],
    borracho: ['está borracho/a!', 'está borracho/a con', 'anime drunk'],
    eat: ['está comiendo!', 'está comiendo con', 'anime eat'],
    comer: ['está comiendo!', 'está comiendo con', 'anime eat'],
    facepalm: ['se da una palmada en la cara!', 'se frustra y se da una palmada en la cara por', 'anime facepalm'],
    palmada: ['se da una palmada en la cara!', 'se frustra y se da una palmada en la cara por', 'anime facepalm'],
    happy: ['está feliz!', 'está feliz por', 'anime happy'],
    feliz: ['está feliz!', 'está feliz por', 'anime happy'],
    hug: ['se abrazó a sí mismo/a!', 'abrazó a', 'anime hug'],
    abrazar: ['se abrazó a sí mismo/a!', 'abrazó a', 'anime hug'],
    kill: ['se mató a sí mismo/a!', 'mató a', 'anime kill'],
    matar: ['se mató a sí mismo/a!', 'mató a', 'anime kill'],
    kiss: ['se besó a sí mismo/a!', 'besó a', 'anime kiss'],
    muak: ['se besó a sí mismo/a!', 'besó a', 'anime kiss'],
    laugh: ['se ríe! (≧▽≦)', 'se está riendo de', 'anime laugh'],
    reirse: ['se ríe! (≧▽≦)', 'se está riendo de', 'anime laugh'],
    lick: ['se lamió a sí mismo/a!', 'lamió a', 'anime lick'],
    lamer: ['se lamió a sí mismo/a!', 'lamió a', 'anime lick'],
    slap: ['se golpeó a sí mismo/a!', 'le dio una bofetada a', 'anime slap'],
    bofetada: ['se golpeó a sí mismo/a!', 'le dio una bofetada a', 'anime slap'],
    sleep: ['está durmiendo profundamente!', 'duerme junto a', 'anime sleep'],
    dormir: ['está durmiendo profundamente!', 'duerme junto a', 'anime sleep'],
    smoke: ['está fumando!', 'está fumando con', 'anime smoke'],
    fumar: ['está fumando!', 'está fumando con', 'anime smoke'],
    spit: ['se escupió a sí mismo/a!', 'escupió a', 'anime spit'],
    escupir: ['se escupió a sí mismo/a!', 'escupió a', 'anime spit'],
    step: ['se pisó a sí mismo/a!', 'pisó sin piedad a', 'anime step'],
    pisar: ['se pisó a sí mismo/a!', 'pisó sin piedad a', 'anime step'],
    think: ['está pensando!', 'está pensando en', 'anime think'],
    pensar: ['está pensando!', 'está pensando en', 'anime think'],
    love: ['está enamorado/a de sí mismo/a!', 'está enamorado/a de', 'anime love'],
    enamorado: ['está enamorado/a de sí mismo/a!', 'está enamorado/a de', 'anime love'],
    enamorada: ['está enamorado/a de sí mismo/a!', 'está enamorado/a de', 'anime love'],
    pat: ['se da palmaditas de autoapoyo!', 'acaricia suavemente a', 'anime head pat'],
    palmadita: ['se da palmaditas de autoapoyo!', 'acaricia suavemente a', 'anime head pat'],
    poke: ['se da un toque curioso!', 'da un golpecito a', 'anime poke'],
    picar: ['se da un toque curioso!', 'da un golpecito a', 'anime poke'],
    pout: ['hace pucheros!', 'está haciendo pucheros por', 'anime pout'],
    pucheros: ['hace pucheros!', 'está haciendo pucheros por', 'anime pout'],
    punch: ['se golpeó a sí mismo/a!', 'golpea con todas sus fuerzas a', 'anime punch'],
    pegar: ['se golpeó a sí mismo/a!', 'golpea con todas sus fuerzas a', 'anime punch'],
    golpear: ['se golpeó a sí mismo/a!', 'golpea con todas sus fuerzas a', 'anime punch'],
    preg: ['se embarazó solito/a... misterioso!', 'le regaló 9 meses de espera a', 'anime shocked'],
    'preñar': ['se embarazó solito/a... misterioso!', 'le regaló 9 meses de espera a', 'anime shocked'],
    embarazar: ['se embarazó solito/a... misterioso!', 'le regaló 9 meses de espera a', 'anime shocked'],
    sprint: ['está haciendo cardio... o eso dice!', 'sale disparado/a al ver acercarse a', 'anime run'],
    correr: ['está haciendo cardio... o eso dice!', 'sale disparado/a al ver acercarse a', 'anime run'],
    sad: ['contempla la lluvia con expresión triste!', 'mira por la ventana y piensa en', 'anime sad'],
    triste: ['contempla la lluvia con expresión triste!', 'mira por la ventana y piensa en', 'anime sad'],
    scared: ['se asusta!', 'está aterrorizado/a de', 'anime scared'],
    asustada: ['se asusta!', 'está aterrorizado/a de', 'anime scared'],
    asustado: ['se asusta!', 'está aterrorizado/a de', 'anime scared'],
    seduce: ['susurra versos de amor al aire!', 'lanza una mirada que derrite a', 'anime wink'],
    seducir: ['susurra versos de amor al aire!', 'lanza una mirada que derrite a', 'anime wink'],
    shy: ['no sabe cómo actuar... se pone rojo/a!', 'baja la mirada tímidamente frente a', 'anime shy'],
    timido: ['no sabe cómo actuar... se pone rojo/a!', 'baja la mirada tímidamente frente a', 'anime shy'],
    timida: ['no sabe cómo actuar... se pone rojo/a!', 'baja la mirada tímidamente frente a', 'anime shy'],
    walk: ['pasea!', 'está caminando con', 'anime walk'],
    caminar: ['pasea!', 'está caminando con', 'anime walk'],
    dramatic: ['está montando un show digno de un Oscar!', 'está actuando dramáticamente por', 'anime dramatic'],
    drama: ['está montando un show digno de un Oscar!', 'está actuando dramáticamente por', 'anime dramatic'],
    kisscheek: ['se besó la mejilla con cariño!', 'besó la mejilla de', 'anime cheek kiss'],
    beso: ['se besó la mejilla con cariño!', 'besó la mejilla de', 'anime cheek kiss'],
    wink: ['se guiñó el ojo en el espejo!', 'le guiñó el ojo a', 'anime wink'],
    'guiñar': ['se guiñó el ojo en el espejo!', 'le guiñó el ojo a', 'anime wink'],
    cringe: ['siente cringe!', 'siente cringe por', 'anime cringe'],
    avergonzarse: ['siente cringe!', 'siente cringe por', 'anime cringe'],
    smug: ['está presumiendo mucho últimamente!', 'está presumiendo ante', 'anime smug'],
    presumir: ['está presumiendo mucho últimamente!', 'está presumiendo ante', 'anime smug'],
    smile: ['está sonriendo!', 'le sonrió a', 'anime smile'],
    sonreir: ['está sonriendo!', 'le sonrió a', 'anime smile'],
    handhold: ['se dio la mano consigo mismo/a!', 'le agarró la mano a', 'anime handhold'],
    mano: ['se dio la mano consigo mismo/a!', 'le agarró la mano a', 'anime handhold'],
    bullying: ['se hace bullying solo… alguien abrácelo!', 'le está haciendo bullying a', 'anime bully'],
    bully: ['se hace bullying solo… alguien abrácelo!', 'le está haciendo bullying a', 'anime bully'],
    wave: ['se saludó en el espejo!', 'está saludando a', 'anime wave'],
    hola: ['se saludó en el espejo!', 'está saludando a', 'anime wave'],
    ola: ['se saludó en el espejo!', 'está saludando a', 'anime wave'],
  }

  const entry = reactions[command.toLowerCase()]
  if (!entry) return
  const [selfTxt, targetTxt, query] = entry
  const str = sameUser
    ? `[ @${fromTag} ] ${selfTxt} ⚶`
    : `[ @${fromTag} ] ${targetTxt} [ @${whoTag} ]! ⚶`
  const mentions = sameUser ? [m.sender] : [m.sender, userId]

  try {
    const mp4s = await searchTenorMp4(query)
    if (!mp4s.length) return conn.sendMessage(m.chat, { text: str, mentions }, { quoted: m })
    const randomMp4 = mp4s[Math.floor(Math.random() * mp4s.length)]
    await conn.sendMessage(m.chat, { video: { url: randomMp4 }, gifPlayback: true, caption: str, mentions }, { quoted: m })
  } catch (e) {
    await conn.sendMessage(m.chat, { text: `📍 ${e?.message || e}` }, { quoted: m })
  }
}

handler.command = ['angry', 'enojado', 'bath', 'bañarse', 'bite', 'morder', 'bleh', 'lengua', 'blush', 'sonrojarse', 'bored', 'aburrido', 'clap', 'aplaudir', 'coffee', 'cafe', 'café', 'cry', 'llorar', 'cuddle', 'acurrucarse', 'dance', 'bailar', 'drunk', 'borracho', 'eat', 'comer', 'facepalm', 'palmada', 'happy', 'feliz', 'hug', 'abrazar', 'kill', 'matar', 'kiss', 'muak', 'laugh', 'reirse', 'lick', 'lamer', 'slap', 'bofetada', 'sleep', 'dormir', 'smoke', 'fumar', 'spit', 'escupir', 'step', 'pisar', 'think', 'pensar', 'love', 'enamorado', 'enamorada', 'pat', 'palmadita', 'poke', 'picar', 'pout', 'pucheros', 'punch', 'pegar', 'golpear', 'preg', 'preñar', 'embarazar', 'sprint', 'correr', 'sad', 'triste', 'scared', 'asustada', 'asustado', 'seduce', 'seducir', 'shy', 'timido', 'timida', 'walk', 'caminar', 'dramatic', 'drama', 'kisscheek', 'beso', 'wink', 'guiñar', 'cringe', 'avergonzarse', 'smug', 'presumir', 'smile', 'sonreir', 'bully', 'bullying', 'mano', 'handhold', 'ola', 'wave', 'hola']
handler.group = true

export default handler
