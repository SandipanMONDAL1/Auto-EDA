# Auto-EDA

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Clerk-6C47FF?style=for-the-badge&logo=clerk&logoColor=white" alt="Clerk" />
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
  <img src="https://img.shields.io/badge/Pandas-150458?style=for-the-badge&logo=pandas&logoColor=white" alt="pandas" />
  <img src="https://img.shields.io/badge/NumPy-013243?style=for-the-badge&logo=numpy&logoColor=white" alt="NumPy" />
  <img src="https://img.shields.io/badge/DuckDB-FFF000?style=for-the-badge&logo=duckdb&logoColor=black" alt="DuckDB" />
  <img src="https://img.shields.io/badge/PyTorch-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white" alt="PyTorch" />
  <img src="https://img.shields.io/badge/Plotly-3F4F75?style=for-the-badge&logo=plotly&logoColor=white" alt="Plotly" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/OpenRouter-6467F2?style=for-the-badge&logo=openai&logoColor=white" alt="OpenRouter" />
</p>

An AI-powered exploratory data analysis (EDA) app. Upload a CSV or Excel file,
then chat with your data or generate a full interactive HTML dashboard
automatically.

## Features

- **AI chat assistant**: streaming conversations with memory and per-user
  history.
- **Chat with your files**: upload a CSV/XLSX and ask questions about it (RAG
  over your data, with DuckDB/pandas analysis).
- **Auto dashboard generation**: an AI agent writes and runs analysis code
  inside a Docker sandbox and produces a downloadable HTML dashboard (Plotly,
  Matplotlib, Seaborn).
- **Voice chat**: speech input in the browser via Moonshine / Hugging Face
  Transformers.
- **Authentication**: sign up / log in with Clerk; users are synced to the
  backend database.
- **Chat history**: browse and reopen previous sessions.

## Tech Stack

| Layer    | Technologies                                                                                                             |
| -------- | ------------------------------------------------------------------------------------------------------------------------ |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, Clerk, Vercel AI SDK, react-markdown                                   |
| Backend  | FastAPI, Uvicorn, Agno (agents), OpenRouter (LLM), Tortoise ORM + SQLite, LanceDB, Sentence-Transformers, DuckDB, pandas |
| Sandbox  | Docker (`python:3.12-slim` image with pandas, numpy, matplotlib, seaborn, scipy, plotly)                                 |

## Project Structure

```
Auto-EDA/
├── backend/
│   ├── app.py            # FastAPI app and API routes
│   ├── chat.py           # Chat agent, RAG, CSV/Excel analysis, history
│   ├── dashboard.py      # AI dashboard generation (Docker sandbox)
│   ├── models.py         # Tortoise ORM models (User)
│   ├── requirements.txt  # Python dependencies
│   ├── data/             # Sample dataset (data.csv)
│   ├── uploads/          # Uploaded files (git-ignored)
│   └── output/           # Generated dashboards (git-ignored)
└── fontend/              # Next.js frontend
    ├── app/
    │   ├── chat/         # Chat page
    │   ├── dashboard/    # Dashboard page
    │   ├── chathistory/  # Past sessions
    │   ├── login/ signup/
    │   └── components/   # Header, VoiceChat, SyncUser
    ├── proxy.ts          # Clerk middleware
    └── package.json
```

## API Endpoints

| Method | Path           | Description                                             |
| ------ | -------------- | ------------------------------------------------------- |
| GET    | `/`            | Health check                                            |
| GET    | `/simple_chat` | Streaming chat (query params `message`, `user_id`)      |
| POST   | `/AI_chat`     | Streaming chat (JSON body)                              |
| POST   | `/ragchat`     | Chat about an uploaded file (multipart: `file`, `data`) |
| POST   | `/dashboard`   | Generate an HTML dashboard from an uploaded file        |
| POST   | `/upload`      | Upload a file                                           |
| POST   | `/history`     | Fetch a user's chat history                             |
| POST   | `/sync-user`   | Sync a Clerk user into the local database               |
| *      | `/api/...`     | Auto-generated CRUD routes for `User`                   |

Interactive docs are available at <http://127.0.0.1:8000/docs> once the backend
is running.

## Quick Start

See [installation.md](installation.md) for the full setup. In short:

```bash
# Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload

# Frontend (new terminal)
cd fontend
npm install
npm run dev
```

Then open <http://localhost:3000>.

## Configuration

| Variable                            | Where          | Purpose                                  |
| ----------------------------------- | -------------- | ---------------------------------------- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `fontend/.env` | Clerk publishable key                    |
| `CLERK_SECRET_KEY`                  | `fontend/.env` | Clerk secret key                         |
| `OPENROUTER_API_KEY`                | `backend/.env` | OpenRouter API key (see installation.md) |

## Security Notes

- Never commit `.env` files or API keys. Both are covered by `.gitignore`.
- The backend currently allows all CORS origins (`*`); restrict this before
  deploying.
- Generated analysis code runs inside Docker, so Docker must be available for
  dashboards.

## License

Add your license here.
