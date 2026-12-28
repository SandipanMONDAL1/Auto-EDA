
import os
import re
from datetime import datetime
from pathlib import Path
from tempfile import TemporaryDirectory

import pandas as pd

from agno.agent import Agent
from agno.db.sqlite import SqliteDb
from agno.models.openrouter import OpenRouter
from agno.tools.csv_toolkit import CsvTools


# ---------------- CONFIG ----------------

API_KEY = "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"
MODEL_ID = "nvidia/nemotron-3.5-lightning:free"

DATA_DIR = Path("uploads").resolve()
OUT_DIR = Path("output").resolve()

DATA_DIR.mkdir(exist_ok=True)
OUT_DIR.mkdir(exist_ok=True)

db = SqliteDb(db_file="agno.db")


# ---------------- DASHBOARD GENERATOR ----------------

def AIdashboard(name, userid):

    file_path = DATA_DIR / Path(name).name

    if not file_path.is_file():
        raise FileNotFoundError(f"Dataset not found: {file_path}")

    with TemporaryDirectory() as temp_dir:

        # CSV FILE

        if file_path.suffix.lower() == ".csv":

            csv_files = [file_path]

        # EXCEL FILE WITH MULTIPLE SHEETS

        elif file_path.suffix.lower() in [".xlsx", ".xls"]:

            csv_files = []

            with pd.ExcelFile(file_path) as excel:

                for i, sheet in enumerate(excel.sheet_names):

                    df = pd.read_excel(
                        excel,
                        sheet_name=sheet
                    )

                    sheet_name = re.sub(r"[^\w-]", "_", sheet)

                    csv_path = (
                        Path(temp_dir) / f"{i}_{sheet_name}.csv"
                    )

                    df.to_csv(csv_path, index=False)

                    csv_files.append(csv_path)

        else:
            raise ValueError("Unsupported file format")

        # AGNO DASHBOARD AGENT

        agent = Agent(
            id="dashboard-agent",
            name="AI Dashboard Assistant",

            model=OpenRouter(
                id=MODEL_ID,
                api_key=API_KEY
            ),

            db=db,

            tools=[
                CsvTools(
                    csvs=csv_files,
                    enable_list_csv_files=True,
                    enable_get_columns=True,
                    enable_query_csv_file=True,
                    enable_read_csv_file=False
                )
            ],

            add_history_to_context=False,
            markdown=False,

            instructions=[
                "You are a professional data analyst.",
                "First list all available CSV files.",
                "Inspect column names and data types.",
                "Each CSV may represent an Excel worksheet.",
                "Use query_csv_file for all calculations.",
                "Use SQL aggregation to analyze all rows.",
                "Analyze all relevant Excel worksheets.",
                "Use only read-only SELECT queries.",
                "Check missing values and statistical information.",
                "Never invent data or statistical results.",
                "Avoid unnecessary and repeated tool calls.",
                "Return compact aggregated query results.",
                "Generate 4-6 meaningful Plotly charts when appropriate.",
                "Generate relevant KPI cards.",
                "Use actual calculated dataset values.",
                "Use Plotly.js CDN.",
                "Create a professional white-themed dashboard.",
                "Use responsive CSS grid layouts.",
                "Use correct vanilla JavaScript.",
                "Embed calculated chart data inside JavaScript.",
                "Do not fetch external dataset files.",
                "Keep HTML, CSS and JavaScript in one HTML file.",
                "Do not generate Python code.",
                "Do not save any files yourself.",
                "Check that every Plotly chart has a valid container.",
                "Return complete HTML code only.",
                "Start with <!DOCTYPE html>.",
                "End with </html>.",
                "Do not include Markdown code fences or explanations.",
                "At least generate 6 chart and not more than 8 charts with 4 to KPI"
            ]
        )

        # GENERATE DASHBOARD

        response = agent.run(
            f"""
            Analyze the dataset named {file_path.name}.

            Generate a beautiful, interactive and responsive
            HTML dashboard using the available CSV files.

            Include meaningful KPIs, charts and insights.

            Use SQL queries to calculate actual values.

            Return only the complete HTML dashboard.
            """,

            user_id=userid,
            stream=False
        )

        # EXTRACT HTML

        html = response.content

        if not isinstance(html, str) or not html.strip():
            raise ValueError("AI returned an empty response.")

        html = html.strip()

        # REMOVE EXTRA TEXT AND MARKDOWN

        start = html.lower().find("<!doctype html>")

        if start == -1:
            start = html.lower().find("<html")

        end = html.lower().rfind("</html>")

        if start == -1 or end == -1:
            raise ValueError("AI returned incomplete HTML.")

        html = html[start:end + len("</html>")]

        # SAVE ONLY ONE HTML FILE

        filename = (
            f"{datetime.now():%Y%m%d_%H%M%S_%f}_dashboard.html"
        )

        output_path = OUT_DIR / filename

        output_path.write_text(
            html,
            encoding="utf-8"
        )

        return str(output_path)
