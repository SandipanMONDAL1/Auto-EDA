# Installation Guide

Step-by-step setup for running Auto-EDA locally.

## Prerequisites

| Tool    | Version        | Used for                         |
| ------- | -------------- | -------------------------------- |
| Python  | 3.12+          | Backend                          |
| Node.js | 20+ (with npm) | Frontend                         |
| Docker  | Latest         | Sandbox for dashboard generation |
| Git     | Any            | Cloning the repo                 |

You will also need:

- An **OpenRouter** API key: <https://openrouter.ai/keys>
- A **Clerk** application (publishable + secret key):
  <https://dashboard.clerk.com>

## 1. Clone the repository

```bash
git clone <your-repo-url>
cd Auto-EDA
```

## 2. Backend setup

```bash
cd backend

# Create and activate a virtual environment
python -m venv .venv
source .venv/bin/activate          # macOS / Linux
# .venv\Scripts\activate           # Windows

# Install dependencies
pip install -r requirements.txt
```

> **Encoding note:** the bundled `requirements.txt` is saved as UTF-16. If `pip`
> fails with a decoding error, convert it to UTF-8 first:
>
> ```bash
> python -c "open('requirements.txt','w',encoding='utf-8').write(open('requirements.txt',encoding='utf-16').read())"
> ```

The first run downloads a Sentence-Transformers embedding model, so it needs
internet access and a little time.

### Configure the OpenRouter API key

`chat.py` and `dashboard.py` currently contain hardcoded `API_KEY` values.
Replace them with an environment variable:

1. Create `backend/.env`:

   ```env
   OPENROUTER_API_KEY=your_openrouter_key_here
   ```

2. In both files, read the key from the environment instead of hardcoding it:

   ```python
   import os
   API_KEY = os.environ["OPENROUTER_API_KEY"]
   ```

   Load the `.env` file with `python-dotenv` (already in `requirements.txt`) by
   calling `load_dotenv()` at the top of `app.py`, or export the variable in
   your shell.

### Run the backend

```bash
uvicorn app:app --reload
```

The API is now available at <http://127.0.0.1:8000> (docs at `/docs`). On first
start it creates `database.sqlite3` and the `uploads/` and `output/` folders
automatically.

Run it from inside the `backend/` directory, because paths such as `uploads/`
and `lancedb/` are relative.

## 3. Docker setup (for dashboards)

Make sure Docker is installed and running:

```bash
docker --version
docker info
```

The `csv-sandbox` image is built automatically the first time you generate a
dashboard (this can take a few minutes). To build it ahead of time, save this as
`Dockerfile.sandbox`:

```dockerfile
FROM python:3.12-slim
RUN pip install --no-cache-dir pandas numpy matplotlib seaborn scipy openpyxl xlrd plotly
WORKDIR /work
```

then run:

```bash
docker build -t csv-sandbox -f Dockerfile.sandbox .
```

## 4. Frontend setup

Open a new terminal:

```bash
cd fontend
npm install
```

Create `fontend/.env`:

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxxxxxxxxxxxxxxx
CLERK_SECRET_KEY=sk_test_xxxxxxxxxxxxxxxx
```

In your Clerk dashboard, set the sign-in / sign-up paths to `/login` and
`/signup` to match the app's routes.

Start the dev server:

```bash
npm run dev
```

Open <http://localhost:3000>.

> The frontend expects the backend at `http://127.0.0.1:8000`. If you change the
> backend host or port, update the URLs in `fontend/app/`.

## 5. Try it out

1. Sign up at <http://localhost:3000/signup>.
2. Go to the chat page and upload `backend/data/data.csv` (a sample sales
   dataset).
3. Ask a question about the data, or open the dashboard page to generate an HTML
   dashboard.

## Production build

```bash
# Frontend
cd fontend
npm run build
npm run start

# Backend (no auto-reload)
cd backend
uvicorn app:app --host 0.0.0.0 --port 8000
```

Before deploying, restrict the CORS `allow_origins` list in `backend/app.py` to
your frontend's domain.

## Troubleshooting

| Problem                                         | Fix                                                                                                      |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `pip install` fails with a decode error         | Convert `requirements.txt` to UTF-8 (see the note above).                                                |
| `ModuleNotFoundError` when starting the backend | Activate the virtual environment and re-run `pip install -r requirements.txt`.                           |
| Dashboard generation fails                      | Confirm Docker is running (`docker info`) and the `csv-sandbox` image builds.                            |
| Auth redirect loop on the frontend              | Check the Clerk keys in `fontend/.env` and restart `npm run dev`.                                        |
| Frontend can't reach the API                    | Confirm the backend is running on port 8000 and CORS is enabled.                                         |
| File upload errors                              | Run `uvicorn` from the `backend/` directory so `uploads/` resolves correctly.                            |
| Port already in use                             | Use `uvicorn app:app --port 8001` or `npm run dev -- -p 3001`, and update the frontend URLs accordingly. |
