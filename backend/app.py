from fastapi import FastAPI, File, Form,Request,UploadFile
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware

from dashboard import AIdashboard
from chat import chat, chatwithfile,get_user_history
from datetime import datetime
import json


from contextlib import asynccontextmanager
from fastrest.routers import DefaultRouter
from tortoise import Tortoise
from models import User

from fastrest.compat.orm import set_default_adapter
from fastrest.compat.orm.tortoise import TortoiseAdapter

set_default_adapter(TortoiseAdapter())

@asynccontextmanager
async def lifespan(app: FastAPI):

    await Tortoise.init(
        db_url="sqlite://database.sqlite3",
        modules={"models": ["models"]},
        _enable_global_fallback=True
    )

    await Tortoise.generate_schemas(safe=True)

    yield

    await Tortoise.close_connections()


app = FastAPI(lifespan=lifespan)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"message": "Hello FastAPI!"}


router = DefaultRouter()

router.serve(
    User,
    search_fields=["name", "email","password"]    
)
app.include_router(router.urls, prefix="/api")

@app.get("/simple_chat")
def simplechat(message: str, user_id: str):  

    return StreamingResponse(
        chat(message, user_id),
        media_type="text/plain"
    )

@app.post("/AI_chat")
async def simplechat(request: Request):

    data = await request.json()

    message = data.get("message")
    user_id = data.get("user_id")

    return StreamingResponse(
        chat(message, user_id),
        media_type="text/plain"
    )

@app.post("/upload")
async def upload(file: UploadFile):
    with open(f"uploads/{file.filename}", "wb") as f:
        f.write(await file.read())

    return {"message": "Uploaded successfully"}



@app.post("/ragchat")
async def upload(
    file: UploadFile = File(...),
    data: str = Form(...)
):
    # Convert JSON string into Python dictionary
    json_data = json.loads(data)

    filename = datetime.now().strftime("%Y%m%d_%H%M%S") + "_" + file.filename

    with open(f"uploads/{filename}", "wb") as f:
        f.write(await file.read())

    message = json_data.get("message")
    user_id = json_data.get("user_id")

    return StreamingResponse(
            chatwithfile(message, user_id,filename),
            media_type="text/plain"
        )



@app.post("/dashboard")
async def create_dashboard(
    file: UploadFile = File(...),
    data: str = Form(...)
):
    # Convert JSON string into Python dictionary
    json_data = json.loads(data)

    filename = datetime.now().strftime("%Y%m%d_%H%M%S") + "_" + file.filename

    with open(f"uploads/{filename}", "wb") as f:
        f.write(await file.read())

    
    user_id = json_data.get("user_id")

    output_path=AIdashboard(filename, user_id)

    return FileResponse(
    path=output_path,
    media_type="text/html"
    )

@app.post("/history")
async def history(request: Request):

    data = await request.json()
    
    user_id = data.get("user_id")

    result=get_user_history(user_id),
    return result


@app.post("/sync-user")
async def sync_user(request: Request):

    data = await request.json()

    user, created = await User.get_or_create(
        clerk_id=data["clerk_id"],
        defaults={
            "name": data["name"],
            "email": data.get("email")
        }
    )

    if not created:
        user.name = data["name"]
        user.email = data.get("email")
        await user.save()

    return {
        "message": "User synced successfully",
        "user_id": user.id,
        "created": created
    }