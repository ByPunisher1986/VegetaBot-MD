import PhoneValidator from '../lib/PhoneValidator.js';
const phoneValidator = new PhoneValidator();

function resolveLidToJid(rawId) {
  if (!rawId) return null;
  if (rawId.endsWith('@s.whatsapp.net')) return rawId;
  if (rawId.endsWith('@lid')) {
    const lidKey = rawId.replace('@lid', '');
    const detection = phoneValidator.detectPhoneInLid(lidKey);
    if (detection.isPhone && detection.jid) return detection.jid;
    return rawId;
  }
  if (/^\d+$/.test(rawId)) return `${rawId}@s.whatsapp.net`;
  return rawId;
}

async function getUserName(conn, jid) {
  try {
    const user = global.db.data.users[jid];
    if (user && typeof user.name === 'string' && user.name.trim() && !/undef|undefined|null|nan/i.test(user.name)) {
      return user.name.trim();
    }
    const contactName = await conn.getName(jid);
    if (contactName) return contactName;
    return jid.split('@')[0];
  } catch {
    return String(jid || '').split('@')[0] || 'usuario';
  }
}

export async function before(m, { conn, participants, groupMetadata }) {
  if (!m.messageStubType || !m.isGroup) return true;
  if (!Array.isArray(m.messageStubParameters) || !m.messageStubParameters.length) return true;

  const chat = global.db.data.chats[m.chat];
  if (!chat?.welcome) return true;
  if (![27, 28, 32].includes(m.messageStubType)) return true;

  const mentions = m.messageStubParameters.map(param => resolveLidToJid(param)).filter(Boolean);
  const who = resolveLidToJid(m.messageStubParameters[0]) || '';
  const userTag = who ? who.split('@')[0] : 'usuario';
  const userName = who ? await getUserName(conn, who) : 'usuario';
  const imgUrl = (who ? await conn.profilePictureUrl(who, 'image').catch(() => null) : null) || global.gokuImg || global.gokuMenu;

  const total = Array.isArray(participants) ? participants.length : (groupMetadata?.participants?.length || 0);
  const quotedOpt = global.fkontak ? { quoted: global.fkontak } : {};

  const sendSafe = async (caption) => {
    if (imgUrl) {
      try {
        await conn.sendMessage(m.chat, { image: { url: imgUrl }, caption, mentions }, quotedOpt);
        return;
      } catch {}
    }
    await conn.sendMessage(m.chat, { text: caption, mentions }, quotedOpt).catch(() => {});
  };

  if (m.messageStubType === 27) {
    const caption = `
*╔══════════════*
*║  Bienvenido/a saiyan*
*║  @${userTag} 𝚊𝚕 𝚐𝚛𝚞𝚙𝚘,*
*║  𝚜𝚒𝚎𝚗𝚝𝚎𝚝𝚎 𝚌𝚘𝚖𝚘 𝚎𝚗 𝚜𝚞 𝚌𝚊𝚜𝚊,*
*║  𝚙𝚎𝚛𝚘 𝚊𝚗𝚝𝚎𝚜 𝚕𝚎𝚎 𝚕𝚊𝚜 𝚛𝚎𝚐𝚕𝚊𝚜*
*║  𝚍𝚎𝚕 𝚐𝚛𝚞𝚙𝚘...*
*║  𝚙𝚘𝚗𝚒𝚎𝚗𝚍𝚘 /𝚛𝚎𝚐𝚕𝚊𝚜,*
*║  𝚙𝚘𝚛 𝚌𝚒𝚎𝚛𝚝𝚘 𝚝𝚎𝚗𝚎𝚖𝚘𝚜*
*║  𝚞𝚗 𝚋𝚘𝚝 𝚗𝚘 𝚝𝚎 𝚊𝚜𝚞𝚜𝚝𝚎𝚜 𝚇𝙳*
*╚══════════════*

\t＃ *Usuario* : ${userName} (@${userTag})
\t＃ *Participantes* : *${total}* en total.

> ${global.textbot || ''}`.trim();
    await sendSafe(caption);
  }

  if (m.messageStubType === 28 || m.messageStubType === 32) {
    const caption = `
*╔══════════════*
*║   Se fue el saiyan*
*║   @${userTag} un saiyan*
*║   de clase baja, no*
*║   pudisteis con*
*║   nosotros,*
*║   un placer haberle*
*║   tenido en*
*║   el grupo, si*
*║   vuelves entrena*
*║   antes, para estar a*
*║   la altura, insecto*
*║*
*║ hasta la vista Saiyan*
*║ 🐲*
*╚══════════════*

\t＃ *Usuario* : ${userName} (@${userTag})
\t＃ *Participantes* : *${total}* en total

> ${global.textbot || ''}`.trim();
    await sendSafe(caption);
  }
  return true;
}
