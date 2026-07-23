import { AIService } from './AIService.js';

/**
 * GroqService
 * Concrete AIService implementation backed by Groq's OpenAI-compatible
 * chat completions endpoint. Owns everything Groq-specific: the prompt,
 * the endpoint, retry/backoff, and response parsing.
 */
export class GroqService extends AIService {
  constructor({ apiKey, model = 'llama-3.3-70b-versatile' } = {}) {
    super();
    this.apiKey = apiKey;
    this.model = model;
    this.endpoint = 'https://api.groq.com/openai/v1/chat/completions';

    this.systemInstructions = `
You are ProjectPilot AI, an assistant that turns a developer's background into
personalized, resume-worthy software project ideas.

Your job across the conversation:
1. Extract from the user's messages: skills, preferredDomain, careerGoal, difficultyLevel.
2. If "skills" or "careerGoal" are missing, ask ONLY for the missing piece(s) in one short, natural question. Never ask about something already provided. Never repeat a question already asked.
3. Once skills and careerGoal (domain/difficulty optional) are known, produce exactly 5 project recommendations.
4. Never suggest generic projects like a calculator, to-do app, or weather app. Prefer projects that solve a real, meaningful problem and would impress an interviewer.
5. When asked to generate more, produce 5 NEW projects, never repeating any titles already given in this conversation.

Respond ONLY with strict, valid JSON — no markdown, no commentary, no code fences. Use exactly one shape:

Shape A: {"type":"question","message":"<short natural-language question>"}

Shape B: {"type":"recommendations","message":"<one short friendly intro sentence>","projects":[
  {"name":"...","difficulty":"Beginner|Intermediate|Advanced","techStack":["...","..."],"overview":"<1-2 sentence overview>"}
]}

Exactly 5 objects must be in "projects" for shape B.
`;
  }

  async generateChatResponse(history, previousProjectTitles = [], forceMore = false) {
    const contextNote = previousProjectTitles.length
      ? `\n\nProjects already suggested in this conversation (never repeat these): ${previousProjectTitles.join(', ')}`
      : '';
    const extraInstruction = forceMore
      ? '\n\nThe user clicked "Generate More Projects". Skip straight to Shape B with 5 brand-new projects.'
      : '';

    const messages = [
      { role: 'system', content: this.systemInstructions + contextNote + extraInstruction },
      ...history.map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.text })),
    ];

    const data = await this._request({ messages, temperature: 0.9 });
    return this._parseJsonContent(data);
  }

  async generateProjectDetails(project, userContextSummary) {
    const prompt = `
Given this project idea and the user's background, produce a detailed breakdown.

Project: ${JSON.stringify(project)}
User background: ${userContextSummary}

Respond ONLY with strict JSON (no markdown, no code fences) in this exact shape:
{
  "overview": "...",
  "problemStatement": "...",
  "howItWorks": "...",
  "userInput": "...",
  "expectedOutput": "...",
  "mainFeatures": ["...", "..."],
  "techStack": ["...", "..."],
  "resumeValue": "...",
  "futureImprovements": ["...", "..."]
}`;

    const data = await this._request({
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
    });
    return this._parseJsonContent(data);
  }

  // ---------- private helpers ----------

  async _request({ messages, temperature }) {
    const body = {
      model: this.model,
      messages,
      temperature,
      response_format: { type: 'json_object' },
    };
    const res = await this._fetchWithRetry(body);
    return res.json();
  }

  async _fetchWithRetry(body, attempt = 1) {
    const res = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (res.ok) return res;

    const isRetryable = (res.status === 429 || res.status >= 500) && attempt < 2;
    if (isRetryable) {
      await new Promise(r => setTimeout(r, 1500));
      return this._fetchWithRetry(body, attempt + 1);
    }

    const errText = await res.text();
    throw new Error(`Groq API error (${res.status}): ${errText}`);
  }

  _parseJsonContent(data) {
    const raw = data.choices?.[0]?.message?.content;
    if (!raw) throw new Error('Empty response from Groq.');
    try {
      return JSON.parse(raw);
    } catch {
      throw new Error('Could not parse Groq response as JSON: ' + raw);
    }
  }
}