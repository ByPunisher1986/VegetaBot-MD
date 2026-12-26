import fs from 'fs'
import os from 'os'
import path from 'path'
import axios from 'axios'
import { execFile } from 'child_process'
import { promisify } from 'util'

const execFileAsync = promisify(execFile)

async function runYtDlp(bin, baseArgs, videoUrl, formato) {
  const stamp = `yt_${Date.now()}_${Math.floor(Math.random() * 100000)}`
  const outTpl = path.join(os.tmpdir(), `${stamp}.%(ext)s`)
  const nodeRuntime = process.execPath ? ['--js-runtimes', `node:${process.execPath}`] : []
  const formatArgs = formato === 'audio'
    ? ['--no-playlist', '--no-warnings', ...nodeRuntime, '-x', '--audio-format', 'mp3', '--max-filesize', '50M', '-o', outTpl, videoUrl]
    : ['--no-playlist', '--no-warnings', ...nodeRuntime, '-f', 'bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/best[height<=720][ext=mp4]/best', '--merge-output-format', 'mp4', '--max-filesize', '50M', '-o', outTpl, videoUrl]

  try {
    await execFileAsync(bin, [...baseArgs, ...formatArgs], { timeout: 90000 })
  } catch (err) {
    // Retry once without --js-runtimes for older yt-dlp builds that don't support the flag
    const msg = String(err?.stderr || err?.message || '')
    if (nodeRuntime.length && /no such option.*js-runtimes|unrecognized/i.test(msg)) {
      const legacyArgs = formatArgs.filter((a) => a !== '--js-runtimes' && !a.startsWith('node:'))
      await execFileAsync(bin, [...baseArgs, ...legacyArgs], { timeout: 90000 })
    } else {
      throw err
    }
  }

  const dirFiles = fs.readdirSync(os.tmpdir()).filter((f) => f.startsWith(stamp + '.'))
  if (!dirFiles.length) throw new Error('yt-dlp no generó el archivo de salida.')
  const filePath = path.join(os.tmpdir(), dirFiles[0])
  try {
    const buffer = fs.readFileSync(filePath)
    if (!buffer.length) throw new Error('Archivo descargado vacío.')
    return buffer
  } finally {
    fs.rmSync(filePath, { force: true })
  }
}

async function tryBochilFallback(videoUrl, formato) {
  const scraper = await import('@bochilteam/scraper')
  const fns = [scraper.youtubedlv2, scraper.youtubedl].filter((fn) => typeof fn === 'function')
  for (const fn of fns) {
    try {
      const info = await fn(videoUrl)
      const bucket = formato === 'audio' ? info?.audio : info?.video
      if (!bucket || typeof bucket !== 'object') continue
      const qualities = Object.keys(bucket)
      const chosenKey = formato === 'audio'
        ? (qualities.find((q) => /128|160|192/i.test(q)) || qualities[0])
        : (qualities.find((q) => /720|480|360/i.test(q)) || qualities[0])
      if (!chosenKey || typeof bucket[chosenKey]?.download !== 'function') continue
      const dlUrl = await bucket[chosenKey].download()
      if (!dlUrl) continue
      const res = await axios.get(dlUrl, { responseType: 'arraybuffer', timeout: 60000, maxContentLength: 55 * 1024 * 1024 })
      const buf = Buffer.from(res.data)
      if (buf.length > 4096) return buf
    } catch {}
  }
  return null
}

/**
 * Descarga audio (mp3) o video (mp4) desde YouTube con múltiples respaldos.
 * @param {string} videoUrl
 * @param {'audio'|'video'} formato
 * @returns {Promise<Buffer>}
 */
export async function downloadYouTubeMedia(videoUrl, formato = 'audio') {
  const errors = []

  // 1. yt-dlp nativo en PATH
  try {
    return await runYtDlp('yt-dlp', [], videoUrl, formato)
  } catch (e) {
    errors.push(`yt-dlp: ${e?.code === 'ENOENT' ? 'no instalado' : (e?.message || e)}`)
  }

  // 2. python3 / python -m yt_dlp
  for (const py of ['python3', 'python']) {
    try {
      return await runYtDlp(py, ['-m', 'yt_dlp'], videoUrl, formato)
    } catch (e) {
      if (e?.code !== 'ENOENT') errors.push(`${py} -m yt_dlp: ${e?.message || e}`)
    }
  }

  // 3. Fallback JS (@bochilteam/scraper)
  try {
    const buf = await tryBochilFallback(videoUrl, formato)
    if (buf) return buf
  } catch (e) {
    errors.push(`scraper: ${e?.message || e}`)
  }

  const allMissingYtDlp = errors.some((e) => e.includes('no instalado'))
  if (allMissingYtDlp) {
    throw new Error('No se pudo descargar de YouTube. Instala yt-dlp en el servidor (pip install -U yt-dlp o pkg install yt-dlp) para descargas estables.')
  }
  throw new Error(`No se pudo descargar desde YouTube (${errors[0] || 'error desconocido'})`)
}

/**
 * Descarga video genérico (Facebook, TikTok, Instagram, Twitter/X, etc.) vía yt-dlp.
 * @param {string} mediaUrl
 * @returns {Promise<Buffer>}
 */
export async function downloadGenericVideo(mediaUrl) {
  const errors = []
  try {
    return await runYtDlp('yt-dlp', [], mediaUrl, 'video')
  } catch (e) {
    errors.push(`yt-dlp: ${e?.code === 'ENOENT' ? 'no instalado' : (e?.message || e)}`)
  }
  for (const py of ['python3', 'python']) {
    try {
      return await runYtDlp(py, ['-m', 'yt_dlp'], mediaUrl, 'video')
    } catch (e) {
      if (e?.code !== 'ENOENT') errors.push(`${py} -m yt_dlp: ${e?.message || e}`)
    }
  }
  throw new Error(`No se pudo descargar el video (${errors[0] || 'yt-dlp no disponible'})`)
}

/**
 * Obtiene título, autor y portada de un enlace de Spotify usando oEmbed público + OG meta.
 * @param {string} spotifyUrl
 */
export async function resolveSpotifyTrackMeta(spotifyUrl) {
  let title = ''
  let author = ''
  let image = null
  try {
    const oembed = await axios.get(`https://open.spotify.com/oembed?url=${encodeURIComponent(spotifyUrl)}`, { timeout: 10000 })
    if (oembed?.data?.title) title = String(oembed.data.title).trim()
    if (oembed?.data?.thumbnail_url) image = oembed.data.thumbnail_url
  } catch {}
  try {
    const page = await axios.get(spotifyUrl, {
      timeout: 10000,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' }
    })
    const html = String(page?.data || '')
    if (!title) {
      const mTitle = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)
      if (mTitle?.[1]) title = mTitle[1].trim()
    }
    const mDesc = html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i)
    if (mDesc?.[1]) {
      const parts = mDesc[1].split('·').map((s) => s.trim()).filter(Boolean)
      if (parts.length >= 1) author = parts[0]
    }
    if (!image) {
      const mImg = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
      if (mImg?.[1]) image = mImg[1]
    }
  } catch {}
  if (!title) throw new Error('No se pudo leer la información de ese enlace de Spotify.')
  return { title, author: author || 'Spotify', image }
}
