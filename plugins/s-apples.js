import fetch from "node-fetch";

let handler = async (m, { conn, text, usedPrefix, command }) => {
if (!global.db.data.chats[m.chat].fSearch && m.isGroup) {
return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ búsquedas ]* estan desactivados...` }, { quoted: m })
}

if (!text) return conn.sendMessage(m.chat, { text: `ᗢ Proporcione una búsqueda en Apple Music.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* Golden Brown.` }, { quoted: m });
await m.react("⏰");
try {
const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(text)}&media=music&limit=10`);
if (!res.ok) throw new Error(`Apple Music API HTTP ${res.status}`);
const data = await res.json();
const items = Array.isArray(data?.results) ? data.results : [];
if (!items.length) throw new Error("No se encontraron resultados en Apple Music.");
const json = items.map(v => ({
  title: v.trackName || v.collectionName || "Sin título",
  type: v.kind === "song" ? "Canción" : (v.kind || "Música"),
  artists: v.artistName || "Desconocido",
  url: v.trackViewUrl || v.collectionViewUrl || "",
  image: v.artworkUrl100 || ""
}));
let result = json.slice(0, 10);
let textMsg = `· ┄ · ⊸ 𔓕 *Apple  :  Search*\n\n\t＃ *Busqueda* : ${text}\n\t＃ *Resultados* : *${result.length}* results\n\t＃ *Fuente* : AppleMusic\n\n\n`;
result.forEach((item, i) => {
textMsg += `⧡ *${i + 1}* : ${item.title}
⧡ *Artista* : ${item.artists}
⧡ *Tipo* : ${item.type || "Desconocido"}
⧡ *Enlace* : ${item.url}\n\n`;
});
textMsg += `> ${textbot}`;
let thumb = null;
try { thumb = Buffer.from(await (await fetch(`https://files.catbox.moe/e3065p.jpg`)).arrayBuffer()); } catch {}
await conn.sendMessage(m.chat, { text: textMsg, mentions: [m.sender], ...(thumb ? { contextInfo: { externalAdReply: { title: "⧿ AppleMusic : Search ⧿", body: botname, thumbnail: thumb, sourceUrl: null, mediaType: 1, renderLargerThumbnail: false } } } : {}) }, { quoted: m });
await m.react("✅");
} catch (err) {
console.error(err);
conn.sendMessage(m.chat, { text: `${err.message}` }, { quoted: m });
}
};

handler.command = ['apples'];
handler.group = false;
export default handler;

