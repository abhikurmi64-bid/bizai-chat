require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname)));

app.post('/api/chat', async (req, res) => {
  try {
    const { messages, system } = req.body;

    const API_KEY = process.env.ANTHROPIC_API_KEY;
    if (!API_KEY) {
      return res.status(500).json({ error: 'ANTHROPIC_API_KEY missing! Environment variable set karein.' });
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'web-search-2025-03-05'
      },
      body: JSON.stringify({
        model: 'claude-opus-4-5',
        max_tokens: 1024,
        system: system || 'You are a helpful business assistant. Respond in Hindi or English based on user language.',
        messages: messages.slice(-20),
        tools: [
          {
            type: 'web_search_20250305',
            name: 'web_search'
          }
        ]
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Anthropic API Error:', response.status, errText);
      return res.status(response.status).json({ error: 'API Error: ' + response.status });
    }

    const data = await response.json();

    let finalText = '';
    if (data.content && Array.isArray(data.content)) {
      for (const block of data.content) {
        if (block.type === 'text') {
          finalText += block.text;
        }
      }
    }

    if (!finalText) finalText = 'Koi response nahi mila. Dobara try karein.';

    res.json({ content: finalText });

  } catch (err) {
    console.error('Server Error:', err);
    res.status(500).json({ error: 'Server error: ' + err.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'BizAI Chat is running!' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('✅ BizAI Chat running on port', PORT);
});
