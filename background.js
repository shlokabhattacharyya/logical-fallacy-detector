chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'ANALYZE_TEXT') {
    callGroq(message.text, message.apiKey)
      .then(data => sendResponse({ success: true, data }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

async function callGroq(text, apiKey) {
  const trimmed = text.slice(0, 12000);

  const system = `You are an expert logician specializing in identifying logical fallacies. Your task is to carefully analyze the given text and detect any logical fallacies present.

IMPORTANT: Analyze fallacies IN CONTEXT. Consider:
- The surrounding arguments and claims
- How statements relate to each other
- The overall narrative flow and consistency
- Whether fallacies appear in response to other claims

Return ONLY a valid JSON array. Each item must have:
- "fallacy": name (e.g. "Ad Hominem", "Strawman", "False Dichotomy")
- "quote": EXACT substring from the text (1-2 sentences max, verbatim)
- "explanation": 1-2 sentences explaining why it's a fallacy in this specific context
- "severity": "high", "medium", or "low"

Detectable fallacies: Ad Hominem, Strawman, False Dichotomy, Slippery Slope, Appeal to Authority, Appeal to Emotion, Hasty Generalization, Red Herring, Circular Reasoning, Bandwagon, Appeal to Nature, Tu Quoque, Whataboutism, False Equivalence, Loaded Question, Post Hoc.

Severity Guidelines:
- HIGH: Fundamentally undermines a major argument, misleading
- MEDIUM: Weakens reasoning but doesn't destroy the argument
- LOW: Minor logical flaws or questionable reasoning

Rules:
- "quote" MUST be verbatim text found in the input (not paraphrased)
- Only flag clear, defensible fallacies, not just strong opinions or disagreements
- Consider the broader context when determining if something is a fallacy
- No fallacies found → return []
- Return ONLY the JSON array, no markdown, no preamble, no code blocks`;

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: `Analyze for logical fallacies, considering context:\n\n${trimmed}` }
      ],
      temperature: 0.1,
      max_tokens: 2000
    })
  });

  if (!res.ok) {
    const e = await res.json();
    throw new Error(e.error?.message || `Groq error ${res.status}`);
  }

  const json = await res.json();
  const raw = json.choices[0]?.message?.content || '[]';
  const clean = raw.replace(/```json|```/g, '').trim();

  try {
    return JSON.parse(clean);
  } catch {
    const match = clean.match(/\[[\s\S]*\]/);
    if (match) return JSON.parse(match[0]);
    return [];
  }
}