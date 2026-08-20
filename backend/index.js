// Load variables from .env (like OPENROUTER_API_KEY) into process.env
require('dotenv').config()

const express = require('express')
const cors = require('cors')

const app = express()
const PORT = process.env.PORT || 3001

// Allow the frontend's localhost and loopback development URLs.
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173']
}))

// Lets us read JSON data sent in a request body as req.body
app.use(express.json())

app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'ai-wallet-copilot-backend' })
})

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY
const AI_MODEL = process.env.AI_MODEL || 'openai/gpt-oss-20b:free'

// This route receives { address, balance, txCount } and responds with
// { summary: "..." } — a plain-English description of the wallet.
app.post('/summarize', async (req, res) => {
  const { address, balance, txCount } = req.body

  if (!address || balance === undefined || txCount === undefined) {
    return res.status(400).json({ error: 'address, balance, and txCount are required' })
  }

  // Fallback: skip the AI call entirely for empty wallets. Saves an API
  // call and gives an instant, predictable response.
  if (txCount === 0) {
    return res.json({
      summary: `This wallet has a balance of ${balance} OKB but no transactions yet. It looks like a brand-new wallet that hasn't been used to send anything on X Layer.`
    })
  }

  const prompt = `You are a friendly assistant that explains crypto wallets in plain English for complete beginners.

Wallet address: ${address}
Balance: ${balance} OKB
Number of transactions sent: ${txCount}

Write a short, friendly summary (2-4 sentences) of this wallet's balance and activity level. Avoid jargon. Do not give financial advice.`

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: AI_MODEL,
        messages: [{ role: 'user', content: prompt }]
      })
    })

    const data = await response.json()

    if (!response.ok) {
      console.error('OpenRouter error:', data)
      return res.status(502).json({ error: 'AI service failed to respond' })
    }

    const summary = data.choices?.[0]?.message?.content

    if (!summary) {
      console.error('Unexpected OpenRouter response:', data)
      return res.status(502).json({ error: 'AI service returned an unexpected response' })
    }

    res.json({ summary })
  } catch (err) {
    console.error('Error calling OpenRouter:', err)
    res.status(500).json({ error: 'Something went wrong generating the summary' })
  }
})

app.listen(PORT, () => {
  console.log(`Backend server running at http://localhost:${PORT}`)
})
