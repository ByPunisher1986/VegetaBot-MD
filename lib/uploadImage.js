import fetch from 'node-fetch';
import { FormData, Blob } from 'formdata-node';
import { fileTypeFromBuffer } from 'file-type';
import crypto from 'crypto';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

async function uploadCatbox(buffer, ext, mime) {
  const form = new FormData();
  const blob = new Blob([buffer], { type: mime });
  const name = `${crypto.randomBytes(5).toString('hex')}.${ext}`;
  form.append('reqtype', 'fileupload');
  form.append('fileToUpload', blob, name);
  const res = await fetch('https://catbox.moe/user/api.php', {
    method: 'POST',
    body: form,
    headers: { 'User-Agent': UA },
  });
  const text = (await res.text()).trim();
  if (!res.ok || !/^https?:\/\//i.test(text)) {
    throw new Error(`Catbox fallo (HTTP ${res.status}): ${text.slice(0, 80)}`);
  }
  return text;
}

async function uploadLitterbox(buffer, ext, mime) {
  const form = new FormData();
  const blob = new Blob([buffer], { type: mime });
  const name = `${crypto.randomBytes(5).toString('hex')}.${ext}`;
  form.append('reqtype', 'fileupload');
  form.append('time', '72h');
  form.append('fileToUpload', blob, name);
  const res = await fetch('https://litterbox.catbox.moe/resources/internals/api.php', {
    method: 'POST',
    body: form,
    headers: { 'User-Agent': UA },
  });
  const text = (await res.text()).trim();
  if (!res.ok || !/^https?:\/\//i.test(text)) {
    throw new Error(`Litterbox fallo (HTTP ${res.status}): ${text.slice(0, 80)}`);
  }
  return text;
}

export default async (buffer) => {
  const detected = (await fileTypeFromBuffer(buffer)) || { ext: 'bin', mime: 'application/octet-stream' };
  const ext = detected.ext || 'bin';
  const mime = detected.mime || 'application/octet-stream';
  try {
    return await uploadCatbox(buffer, ext, mime);
  } catch {
    return await uploadLitterbox(buffer, ext, mime);
  }
};
