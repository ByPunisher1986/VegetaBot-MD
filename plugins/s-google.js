import fetch from 'node-fetch';
import axios from 'axios';
import * as cheerio from 'cheerio';

async function searchWeb(query) {
  const results = [];
  try {
    const res = await axios.get('https://www.bing.com/search', {
      params: { q: query, setlang: 'es' },
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept-Language': 'es-ES,es;q=0.9',
      },
      timeout: 12000,
    });
    const $ = cheerio.load(res.data);
    $('li.b_algo').each((_, el) => {
      const a = $(el).find('h2 a').first();
      const title = a.text().trim();
      const url = a.attr('href') || '';
      const description = $(el).find('.b_caption p, p').first().text().trim() || 'Sin descripción';
      if (title && /^https?:\/\//i.test(url)) {
        results.push({ title, description, url });
      }
    });
  } catch {}
  if (!results.length) {
    try {
      const { data } = await axios.get('https://es.wikipedia.org/w/api.php', {
        params: { action: 'opensearch', search: query, limit: 5, format: 'json' },
        timeout: 10000,
      });
      const titles = data?.[1] || [];
      const descs = data?.[2] || [];
      const urls = data?.[3] || [];
      for (let i = 0; i < titles.length; i++) {
        results.push({ title: titles[i], description: descs[i] || 'Artículo de Wikipedia', url: urls[i] });
      }
    } catch {}
  }
  return results;
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
if (!global.db.data.chats[m.chat].fSearch && m.isGroup) {
return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ búsquedas ]* estan desactivados...` }, { quoted: m })
}

if (!text) return conn.sendMessage(m.chat, { text: `ᗢ Proporcione una petición para buscar en Google.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* Arboles` }, { quoted: m });
try {
await m.react("⏰");
const items = await searchWeb(text);
if (!items.length) return conn.sendMessage(m.chat, { text: `No se han encontrado resultados.` }, { quoted: m });
const top = items.slice(0, 5);
let replyMessage = `· ┄ · ⊸ 𔓕 *Google  :  Search*\n\n\t＃ *Busqueda* : ${text}\n\t＃ *Resultados* : *${top.length}* results\n\t＃ *Fuente* : Web\n\n\n`;
top.forEach((item) => {
replyMessage += `⧡ *Titulo* : ${item.title}\n`;
replyMessage += `⧡ *Desc* : ${item.description}\n`;
replyMessage += `⧡ *URL* : ${item.url}\n\n\n`;
});
replyMessage += `> ${textbot}`;
let thumb = null;
try { thumb = Buffer.from(await (await fetch(`https://files.catbox.moe/zdwlml.jpg`)).arrayBuffer()); } catch {}
await conn.sendMessage(m.chat, { text: replyMessage, mentions: [m.sender], ...(thumb ? { contextInfo: { externalAdReply: { title: "⧿ Google : Search ⧿", body: botname, thumbnail: thumb, sourceUrl: null, mediaType: 1, renderLargerThumbnail: false } } } : {}) }, { quoted: m });
await m.react("✅");
} catch (error) {
conn.sendMessage(m.chat, { text: `${error.message}` }, { quoted: m });
}};

handler.command = ['google'];
export default handler;
