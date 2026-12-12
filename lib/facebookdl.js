import axios from 'axios'
import * as cheerio from 'cheerio'

const DEFAULT_HEADERS = {
  accept: '*/*',
  'accept-language': 'en-US,en;q=0.9',
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
}

export async function facebookdl(url) {
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
    throw new TypeError('Se requiere una URL válida')
  }

  const { data: html } = await axios.get('https://fdownloader.net/es', {
    headers: DEFAULT_HEADERS,
    timeout: 15000
  })

  const k_url_search = /k_url_search="(.*?)"/.exec(html)?.[1]
  const k_exp = /k_exp="(.*?)"/.exec(html)?.[1]
  const k_token = /k_token="(.*?)"/.exec(html)?.[1]
  if (!k_url_search || !k_exp || !k_token) {
    throw new Error('No se pudieron extraer los tokens de fdownloader.net')
  }

  const form = new URLSearchParams({
    k_exp,
    k_token,
    q: url,
    lang: 'en',
    web: 'fdownloader.net',
    v: 'v2',
    w: ''
  })

  const { data } = await axios.post(k_url_search, form.toString(), {
    headers: {
      ...DEFAULT_HEADERS,
      'content-type': 'application/x-www-form-urlencoded',
      referer: 'https://fdownloader.net/'
    },
    timeout: 15000
  })

  const $ = cheerio.load(data.data || '')
  const thumbnail = $('.thumbnail > .image-fb > img').attr('src') || ''
  const duration = $('.content > .clearfix > p').text() || undefined
  const video = $('table.table')
    .eq(0)
    .find('tbody > tr')
    .map((_, el) => {
      const $td = $(el).find('td')
      const quality = $td.eq(0).text()
      const href = $td.eq(2).find('a').attr('href')
      if (href) {
        return { quality, download: () => Promise.resolve(href) }
      }
      return false
    })
    .toArray()
    .filter(Boolean)

  const audioUrl = $('#audioUrl').attr('value')
  const audio = audioUrl
    ? [{ quality: '7kbps', download: () => Promise.resolve(audioUrl) }]
    : []

  return { thumbnail, duration, video, audio }
}

export async function convert(url, v_id, ftype, videoUrl, videoType, videoCodec, audioUrl, audioType, fquality, fname, exp, token) {
  const form = new URLSearchParams({
    ftype,
    v_id,
    videoUrl,
    videoType,
    videoCodec,
    audioUrl,
    audioType,
    fquality,
    fname,
    exp,
    token,
    cv: 'v2'
  })
  const { data } = await axios.post(url, form.toString(), {
    headers: {
      ...DEFAULT_HEADERS,
      'content-type': 'application/x-www-form-urlencoded'
    },
    timeout: 15000
  })
  return data
}
