# ProjectPilot AI

An AI chatbot landing page + app that turns your skills and goals into five resume-worthy project ideas, powered by Groq. Vanilla HTML/CSS/JS with ES6 classes and ES modules — no framework, no backend, everything persists in localStorage.

## Setup
1. Get a free Groq API key at https://console.groq.com/keys
2. Open `js/app.js` and replace `YOUR_GROQ_API_KEY` with your key
3. Serve the folder over http — modules don't load from `file://`:
   `npx serve` (or VS Code Live Server), then open the shown localhost URL

## Architecture
- `services/AIService.js` — abstract contract any AI provider implements
- `services/GroqService.js` — Groq-specific implementation (extends AIService)
- `managers/StorageManager.js` — all localStorage reads/writes
- `managers/ChatManager.js` — chat lifecycle (create/select/rename/delete/messages)
- `managers/UIManager.js` — all DOM rendering and event capture
- `engine/RecommendationEngine.js` — turns AI JSON into usable project objects
- `app.js` — wires everything together; the only class aware of all the others

## Security note
The Groq key is visible in browser devtools since there's no backend. Fine for a demo/interview project — for production, proxy calls through a small backend.