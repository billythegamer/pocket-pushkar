import fs from 'fs';
import path from 'path';

function readProjectFile(filename, fallback = '') {
  try {
    const filePath = path.join(process.cwd(), filename);
    return fs.readFileSync(filePath, 'utf8').trim();
  } catch {
    return fallback;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(500).json({
      error: 'GEMINI_API_KEY is not configured on the server yet. Add it in Vercel Project Settings → Environment Variables.'
    });
  }

  const model = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const multiBubble = body.multiBubble !== false;
    const contextLimit = Math.min(40, Math.max(4, Number(body.contextLimit) || 24));

    // Read persona & memories from project root (easy for Pushkar to update & redeploy)
    // Optional client-side overrides from the Setup tab are supported for testing.
    const persona = (typeof body.personaOverride === 'string' && body.personaOverride.trim())
      ? body.personaOverride.trim()
      : readProjectFile('persona_prompt.md', 'You are Pocket Pushkar, a warm, playful, unpredictable AI companion styled after Pushkar\'s personality.');

    const memories = (typeof body.memoriesOverride === 'string' && body.memoriesOverride.trim())
      ? body.memoriesOverride.trim()
      : readProjectFile('memories.md', '');

    const multiBubbleInstruction = multiBubble
      ? '\n\nFormatting rule: For casual, playful, or flirty replies, split your response into 2 or 3 short separate chat bubbles using `|||` as the separator. For serious/emotional support or intellectual deep-dives, keep it to 1 or 2 fuller bubbles (still natural Hinglish).'
      : '\n\nFormatting rule: Reply in one single concise message (no `|||` separator).';

    const systemText = `${persona}\n\n---\nCURATED MEMORIES & INSIDE JOKES:\n${memories}${multiBubbleInstruction}`;

    // Stateless: no messages are logged or stored on the server
    const recent = messages
      .slice(-contextLimit)
      .filter(m => m && typeof m.text === 'string' && m.text.trim())
      .map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text.trim() }]
      }));

    if (recent.length === 0) {
      return res.status(400).json({ error: 'No valid messages provided.' });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const upstream = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemText }] },
        contents: recent,
        generationConfig: {
          temperature: 0.9,
          topP: 0.95,
          maxOutputTokens: 512
        }
      })
    });

    if (!upstream.ok) {
      const errData = await upstream.json().catch(() => ({}));
      const msg = errData?.error?.message || `Gemini API returned HTTP ${upstream.status}`;
      return res.status(upstream.status).json({ error: msg });
    }

    const data = await upstream.json();
    const raw = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();

    if (!raw) {
      return res.status(502).json({ error: 'Empty response from Gemini API.' });
    }

    const bubbles = multiBubble
      ? raw.split('|||').map(s => s.trim()).filter(Boolean).slice(0, 4)
      : [raw.replace(/\|\|\|/g, '\n')];

    return res.status(200).json({
      bubbles: bubbles.length ? bubbles : [raw]
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Unexpected server error.' });
  }
}
