import fetch from 'node-fetch';

let handler = async (m, {conn, text, args, usedPrefix, command}) => { 
if (!global.db.data.chats[m.chat].fAjustes && m.isGroup) {
return conn.sendMessage(m.chat, { text: `📍  Los comandos de *[ herramientas ]* estan desactivados...` }, { quoted: m })
}

if (!args[0]) return conn.reply(m.chat, `ᗢ Proporcione un enlace cualquiera de Google.\n\n\t⚶ Por ejemplo:\n*${usedPrefix + command}* https://ejemplo.con`, m);
await m.react("⏰");
let nameIds = `${botname}\n> ${textbot}`;
 try {
 const ss = await (await fetch(`https://image.thum.io/get/fullpage/${args[0]}`)).buffer();
 await conn.sendFile(m.chat, ss, '', nameIds, m);
 await m.react("✅");
 } catch {
 try {
 const ss2 = `https://api.screenshotmachine.com/?key=c04d3a&url=${encodeURIComponent(args[0])}&dimension=720x720`;
 await conn.sendMessage(m.chat, {image: {url: ss2}, caption: nameIds}, {quoted: m});
 await m.react("✅");
 } catch (err) {
 await conn.sendMessage(m.chat, { text: `No se pudo tomar la captura: ${err?.message || 'error de red'}` }, { quoted: m });
 }
 }
}; 
 
handler.command = ["ss"]; 
export default handler


