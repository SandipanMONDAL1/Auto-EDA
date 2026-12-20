import os
from pathlib import Path

from agno.agent import Agent, RunEvent
from agno.db.sqlite import SqliteDb
from agno.models.openrouter import OpenRouter
from agno.knowledge.knowledge import Knowledge
from agno.knowledge.embedder.sentence_transformer import SentenceTransformerEmbedder
from agno.vectordb.lancedb import LanceDb

import duckdb
import pandas as pd
from agno.tools.csv_toolkit import CsvTools
# CONFIG
API_KEY = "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"
UPLOAD_DIR = Path("uploads").resolve()

db = SqliteDb(db_file="../agno.db")


# RAG
knowledge = Knowledge(
    vector_db=LanceDb(
        uri="./lancedb",
        table_name="documents",
        embedder=SentenceTransformerEmbedder()
    )
)


# AGENT
agent = Agent(
    id="chat-agent",
    name="AI Chat Assistant",
    model=OpenRouter(
        id="openrouter/free",
        api_key=API_KEY
    ),
    db=db,
    knowledge=knowledge,
    add_history_to_context=True,
    enable_agentic_memory=True,
    add_knowledge_to_context=True,
    search_knowledge=False,
    markdown=True
)

# NORMAL CHAT
def chat(message, user_id):
    for event in agent.run(message, user_id=user_id, stream=True):
        if event.event == RunEvent.run_content and event.content:
            yield event.content


# ANALYSE CSV OR EXCEL
def analyse_csv_xlsx(path, message, user_id):

    path = Path(path)

    # CSV FILE
    if path.suffix.lower() == ".csv":
        csv_files = [path]

    # EXCEL FILE WITH MULTIPLE SHEETS
    elif path.suffix.lower() in [".xlsx", ".xls"]:

        excel = pd.ExcelFile(path)

        csv_files = []

        for sheet in excel.sheet_names:

            df = pd.read_excel(
                excel,
                sheet_name=sheet
            )

            csv_path = UPLOAD_DIR / f"{path.stem}_{sheet}.csv"

            df.to_csv(
                csv_path,
                index=False
            )

            csv_files.append(csv_path)

    else:
        raise ValueError("Unsupported file format")

    # AGNO CSV AGENT
    file_agent = Agent(
        id="csv-agent",
        name="CSV and Excel Analyst",

        model=OpenRouter(
            id="openrouter/free",
            api_key=API_KEY
        ),

        db=db,

        tools=[
            CsvTools(
                csvs=csv_files,
                enable_list_csv_files=True,
                enable_get_columns=True,
                enable_query_csv_file=True,
                enable_read_csv_file=True
            )
        ],

        instructions=[
            "You are a professional data analyst.",
            "First inspect the available CSV files and their columns.",
            "Each CSV file represents a dataset or an Excel worksheet.",
            "Use query_csv_file for data analysis.",
            "Consider all rows when performing calculations.",
            "Use SQL aggregation for accurate calculations.",
            "When asked to compare worksheets, analyze all relevant sheets.",
            "Combine data from multiple sheets when requested.",
            "Check column names before writing queries.",
            "Never invent data or results.",
            "Explain findings clearly using Markdown."
        ],

        add_history_to_context=True,
        enable_agentic_memory=True,
        markdown=True
    )

    # STREAM RESPONSE
    for event in file_agent.run(
        message,
        user_id=user_id,
        stream=True
    ):
        if event.event == RunEvent.run_content and event.content:
            yield event.content

# CHAT WITH FILE
def chatwithfile(message, user_id, filename):
    path = UPLOAD_DIR / filename
    if path.suffix.lower() in [".csv", ".xlsx"]:
        yield from analyse_csv_xlsx(path, message, user_id)
    else:
        knowledge.insert(path=str(path), user_id=user_id)

        for event in agent.run(message, user_id=user_id, stream=True):
            if event.event == RunEvent.run_content and event.content:
                yield event.content



# CHAT HISTORY
def get_user_history(user_id):
    return [
        {
            "session_id": s.session_id,
            "history": [
                {"role": m.role, "content": m.content}
                for m in agent.get_chat_history(session_id=s.session_id)
            ]
        }
        for s in db.get_sessions(user_id=user_id)
    ]