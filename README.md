# CareerCipher

**Decode your hireability.** An AI-powered resume intelligence platform that scores ATS compatibility, detects missing keywords, matches against job descriptions, and generates downloadable PDF reports.

## Highlights

- **PDF Resume Upload** — Parse and extract text from PDF resumes
- **ATS Score** — Compatibility scoring with section breakdown (formatting, skills, experience, education)
- **Keyword Analysis** — Matched vs missing keywords against job description
- **Job Matching** — Percentage match score for target role
- **AI Feedback** — OpenAI-powered suggestions (with intelligent local fallback)
- **Download Report** — Exportable styled PDF analysis report

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | Next.js 14, TypeScript, Tailwind CSS |
| Backend | NestJS, TypeScript, Multer |
| AI | OpenAI API (gpt-4o-mini) |
| Database | MongoDB, Mongoose |
| PDF | pdf-parse |

## Quick Start

```bash
# Backend
cd server
cp .env.example .env
npm install
npm run dev     # http://localhost:5002

# Frontend (new terminal)
cd client
npm install
npm run dev     # http://localhost:3000
```

### OpenAI (Optional)

Add your key to `server/.env` for real AI analysis:
```
OPENAI_API_KEY=sk-your-key-here
```

Without a key, the app uses intelligent local analysis (keyword matching + ATS heuristics).

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/resume/analyze` | Upload PDF + job details, get analysis |
| GET | `/api/resume/history` | Recent analyses |
| GET | `/api/resume/:id` | Get single analysis |
| GET | `/api/resume/:id/report` | Download HTML report |

## Demo

1. Open http://localhost:3000
2. Upload a PDF resume
3. Enter job title: `MERN Full Stack Developer`
4. Paste a job description with relevant skills
5. Click **Analyze Resume**
6. Download the report
