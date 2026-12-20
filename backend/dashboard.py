import os
import subprocess
from datetime import datetime
from pathlib import Path

from agno.agent import Agent
from agno.db.sqlite import SqliteDb
from agno.models.openrouter import OpenRouter


# ---------------- CONFIG ----------------

API_KEY = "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"
MODEL_ID = "openrouter/free"
IMAGE = "csv-sandbox"

DATA_DIR = Path("uploads").resolve()
OUT_DIR = Path("output").resolve()

DATA_DIR.mkdir(exist_ok=True)
OUT_DIR.mkdir(exist_ok=True)


# ---------------- DOCKERFILE ----------------

DOCKERFILE = """
FROM python:3.12-slim

RUN pip install --no-cache-dir \
    pandas \
    numpy \
    matplotlib \
    seaborn \
    scipy \
    openpyxl \
    xlrd \
    plotly

WORKDIR /work
"""


# ---------------- DOCKER SETUP ----------------

def setup_docker():

    result = subprocess.run(
        ["docker", "image", "inspect", IMAGE],
        capture_output=True
    )

    if result.returncode == 0:
        return

    subprocess.run(
        ["docker", "build", "-t", IMAGE, "-"],
        input=DOCKERFILE,
        text=True,
        check=True
    )


# ---------------- DATA FILES ----------------

def list_files():

    extensions = [".csv", ".xls", ".xlsx"]

    files = [
        file.name
        for file in DATA_DIR.iterdir()
        if file.suffix.lower() in extensions
    ]

    return "\n".join(files) or "No files found."


# ---------------- PYTHON EXECUTION ----------------

def run_python(code: str):

    command = [
        "docker", "run", "--rm", "-i",
        "--network", "none",
        "--memory", "512m",
        "--cpus", "1",
        "-e", "MPLBACKEND=Agg",
        "-e", "PYTHONIOENCODING=utf-8",
        "-v", f"{DATA_DIR}:/data:ro",
        "-v", f"{OUT_DIR}:/output",
        IMAGE,
        "python", "-X", "utf8", "-"
    ]

    try:

        result = subprocess.run(
            command,
            input=code,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=180
        )

        return (
            result.stdout + result.stderr
        )[:6000] or "No output"

    except subprocess.TimeoutExpired:

        return "Execution timed out."

# ---------------- AGNO AGENT ----------------

agent = Agent(
    id="dashboard-agent",
    name="AI Dashboard Assistant",

    model=OpenRouter(
        id=MODEL_ID,
        api_key=API_KEY
    ),

    db=SqliteDb(
        db_file="agno.db"
    ),

    tools=[
        list_files,
        run_python
    ],

    add_history_to_context=True,
    markdown=True,

    instructions=[
    "You are a professional data analyst.",
    "Dataset files are available inside /data.",
    "Always call list_files first.",
    "Use run_python to inspect and analyze the dataset.",
    "Perform data inspection and dashboard generation efficiently.",
    "Avoid unnecessary tool calls.",
    "Do not repeat successful Python executions.",
    "Generate 4-6 meaningful Plotly charts.",
    "Use actual dataset values.",
    "Use Plotly.js CDN.",
    "Keep everything inside one HTML file.",
    "Do not save HTML files yourself.",
    "Return complete HTML code only.",
    "do not give any text like **Complete HTML dashboard (one file, uses Plotly.js CDN, all charts built from the actual dataset)** directly write the html",
    "write correct vanella js",
    "always recheck the html dashboard before giving the result"
]
)


# ---------------- DASHBOARD GENERATOR ----------------

def AIdashboard(name, userid):

    try:

        setup_docker()

        # Check uploaded file

        file_path = DATA_DIR / Path(name).name

        if not file_path.exists():
            raise FileNotFoundError(
                f"Dataset not found: {file_path}"
            )

        # Generate dashboard

        response = agent.run(
            f"""
            Analyze the dataset named {Path(name).name}.

            Inspect its columns, data types, missing values
            and statistical information.

            Generate a beautiful, professional and responsive
            HTML dashboard with multiple meaningful Plotly charts.

            All charts must use actual dataset values.

            Use Plotly.js CDN.

            Keep everything inside ONE HTML file.

            Do not save any files.

            Return only the complete HTML code.
            """,

            user_id=userid,
            stream=False
        )

        # Get HTML response

        html = response.content

        if not html:
            raise ValueError("AI returned an empty response.")

        html = html.strip()

        # Remove Markdown code fences

        if html.startswith("```"):

            html = html.split("\n", 1)[1]

            html = html.rsplit("```", 1)[0].strip()

        # Save only ONE HTML file

        filename = (
            f"{datetime.now():%Y%m%d_%H%M%S}_dashboard.html"
        )

        path = OUT_DIR / filename

        path.write_text(
            html,
            encoding="utf-8"
        )

        return str(path)

    except Exception as e:

        print("Dashboard Error:", e)

        raise
