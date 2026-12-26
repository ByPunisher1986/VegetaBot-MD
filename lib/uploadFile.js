import fetch from 'node-fetch';
import { FormData, Blob } from 'formdata-node';
import { fileTypeFromBuffer } from 'file-type';
import uploadImage from './uploadImage.js';

const fileIO = async (buffer) => {
  const { ext = 'bin', mime = 'application/octet-stream' } = (await fileTypeFromBuffer(buffer)) || {};
  const form = new FormData();
  const blob = new Blob([buffer], { type: mime });
  form.append('file', blob, 'tmp.' + ext);
  const res = await fetch('https://file.io/?expires=1d', {
    method: 'POST',
    body: form,
  });
  const json = await res.json();
  if (!json.success || !json.link) throw new Error('file.io upload failed');
  return json.link;
};

export default async function (inp) {
  const buf = Array.isArray(inp) ? inp[0] : inp;
  let lastErr;
  for (const uploader of [uploadImage, fileIO]) {
    try {
      return await uploader(buf);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('No se pudo subir el archivo.');
}
