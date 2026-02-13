# Curiosity Engine

Curiosity Engine is a full-stack idea generator that helps people mix their interests into interdisciplinary projects, then provides learning guidance, free resources, and career framing.

## Tech stack
- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express
- Storage (MVP): JSON files in `server/src/data`
- AI: OpenRouter (free-tier friendly) with a swappable service layer

## Folder structure
```
prj1-app/
  .env.example
  index.html
  postcss.config.js
  render.yaml
  tailwind.config.js
  vercel.json
  vite.config.js
  src/
    App.jsx
    index.css
    data/
      catalog.js
    services/
      api.js
  server/
    .env.example
    package.json
    src/
      index.js
      middleware/
        errorHandler.js
      routes/
        career.js
        guidance.js
        ideas.js
        profiles.js
        projects.js
      services/
        aiService.js
        promptTemplates.js
      data/
        profiles.json
        projects.json
        store.js
```

## Setup

### 1. Frontend
```bash
cd prj1-app
npm install
npm run dev
```

### 2. Backend
```bash
cd prj1-app/server
npm install
copy .env.example .env
npm run dev
```

The frontend proxies `/api` to `http://localhost:8080` in development.

## Environment variables
Frontend:
- Copy `.env.example` to `.env` only for deployed mode.
- Set `VITE_API_BASE=https://your-api.onrender.com/api`.

Backend:
- See `server/.env.example`.

Required for real AI calls (free options):
- `OPENROUTER_API_KEY` with `AI_PROVIDER=openrouter` and `AI_MODEL=openrouter/free`
- Or `GROQ_API_KEY` with `AI_PROVIDER=groq` and `AI_MODEL=llama-3.3-70b-versatile`

If no key is set, the server returns mock AI responses for the MVP.

## Free deployment (Render + Vercel)

If your Git repository root is one level above this folder, set both platforms' project root to `prj1-app`.

### 1. Deploy backend to Render
1. Create a new **Blueprint** in Render and point it to this repo.
2. Render will read `render.yaml` and create the API service.
3. In Render service env vars, add:
   - `OPENROUTER_API_KEY` (or `GROQ_API_KEY`)
   - `AI_PROVIDER` / `AI_MODEL` as needed
   - `AI_SITE_URL=https://your-app.vercel.app`
4. Deploy and verify health:
   - `https://your-api.onrender.com/api/health`

### 2. Deploy frontend to Vercel
1. Import the same repo in Vercel.
2. Vercel will use `vercel.json` (`vite` + `dist` output).
3. Add env var in Vercel:
   - `VITE_API_BASE=https://your-api.onrender.com/api`
4. Deploy and open your app URL:
   - `https://your-app.vercel.app`

## API overview
- `POST /api/profile` - Store profile data
- `POST /api/ideas/generate` - Generate 3 project ideas
- `POST /api/ideas/refine` - Refine an idea with a note
- `POST /api/guidance` - Generate learning guidance
- `POST /api/career` - Generate career pathways (scaffolded)
- `GET /api/projects` - List saved projects
- `POST /api/projects` - Save a project
- `DELETE /api/projects/:id` - Delete a project

## Example AI prompt template
The AI service layer lives in `server/src/services/promptTemplates.js`. Example:

```txt
Generate learning guidance for the project idea. Include beginner roadmap, deep understanding, resources, build paths, and a light career section.

Profile JSON:
{...}

Idea JSON:
{...}

Return JSON with this shape:
{
  "beginnerRoadmap": { "coreConcepts": [], "freeLearningPath": [] },
  "deepUnderstanding": [ { "topic": "", "explanation": "" } ],
  "resources": { "youtubeQueries": [], "courseTopics": [], "reddits": [], "forums": [], "githubRepos": [] },
  "buildPaths": { "apiApproach": [], "diyApproach": [], "budgetAlternatives": [] },
  "career": { "publishWhere": [], "companies": [], "roles": [], "approachTips": [], "portfolioTips": [] }
}
```

## Notes
- JSON storage is used for the MVP. Replace `server/src/data/store.js` with MongoDB when ready.
- `package-lock.json` will update after you install dependencies.
