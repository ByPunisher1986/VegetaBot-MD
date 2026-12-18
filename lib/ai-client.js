import axios from 'axios'

const DEFAULT_SYSTEM = {
  chatgpt: 'Eres un asistente útil y conciso. Responde en el mismo idioma que el usuario.',
  claude: 'Eres un asistente analítico, claro y amable. Responde en el mismo idioma que el usuario.',
  dolphin: 'Eres un asistente directo, creativo y claro. Responde en el mismo idioma que el usuario.',
}

export async function askFreeAI(prompt, persona = 'chatgpt') {
  const systemPrompt = DEFAULT_SYSTEM[persona] || DEFAULT_SYSTEM.chatgpt

  if (process.env.GROQ_API_KEY) {
    const { data } = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: process.env.GROQ_MODEL || 'llama-3.1-8b-instant',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
      },
      {
        headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
        timeout: 20000,
      }
    )
    const reply = data?.choices?.[0]?.message?.content?.trim()
    if (reply) return reply
  }

  if (process.env.OPENAI_API_KEY) {
    const { data } = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
      },
      {
        headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
        timeout: 20000,
      }
    )
    const reply = data?.choices?.[0]?.message?.content?.trim()
    if (reply) return reply
  }

  if (process.env.GEMINI_API_KEY) {
    const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash'
    const { data } = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
      {
        contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${prompt}` }] }],
      },
      { timeout: 20000 }
    )
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
    if (reply) return reply
  }

  try {
    const res = await axios.get(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`, {
      timeout: 20000,
      validateStatus: () => true,
    })
    if (res.status === 200 && typeof res.data === 'string' && res.data.trim()) {
      return res.data.trim()
    }
    if (res.status === 402 || res.status === 429) {
      throw new Error('Límite temporal de la IA gratuita alcanzado. Espera ~45s o configura GROQ_API_KEY, GEMINI_API_KEY u OPENAI_API_KEY.')
    }
    throw new Error('La IA gratuita pública no está disponible ahora. Configura GROQ_API_KEY, GEMINI_API_KEY u OPENAI_API_KEY en el entorno del servidor.')
  } catch (err) {
    throw new Error(err?.message || 'No se pudo contactar con el servicio de IA.')
  }
}
