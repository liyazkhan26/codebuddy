from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session
from jose import jwt
import re

from app.core.analyzer import analyze_code
from app.core.sandbox import run_code
from app.llm.llm_client import ask_llm
from app.llm.prompt_builder import build_prompt
from app.database import engine, SessionLocal
from app.models import Base, Attempt, Conversation, User
from app.auth import router as auth_router

SECRET_KEY = "codebuddysecret"
ALGORITHM = "HS256"

# =========================
# App Setup
# =========================

app = FastAPI(title="CodeBuddy API 🚀")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)
app.include_router(auth_router)

# =========================
# Request Model
# =========================

class CodeInput(BaseModel):
    problem_title: str
    problem_description: str
    user_code: str


# =========================
# Helper: Get Current User ID
# =========================

def get_user_id_from_token(request: Request, db: Session):
    auth_header = request.headers.get("Authorization")

    if not auth_header:
        return None

    try:
        token = auth_header.replace("Bearer ", "")
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email = payload.get("sub")

        user = db.query(User).filter(User.email == email).first()
        if user:
            return user.id

    except Exception:
        return None

    return None


# =========================
# Root Endpoint
# =========================

@app.get("/")
def home():
    return {"message": "CodeBuddy backend running 🚀"}


# =========================
# History Endpoint
# =========================

@app.get("/history")
def get_history(request: Request):

    db: Session = SessionLocal()
    user_id = get_user_id_from_token(request, db)

    if not user_id:
        db.close()
        return {"history": []}

    conversations = (
        db.query(Conversation)
        .filter(Conversation.user_id == user_id)
        .order_by(Conversation.id.asc())
        .all()
    )

    history = []
    current_chat = None

    for convo in conversations:
        if convo.role == "user":
            if current_chat:
                history.append(current_chat)

            current_chat = {
                "id": convo.id,
                "problem_title": convo.content,
                "conversation": [
                    {"role": "user", "content": convo.content}
                ],
            }

        elif convo.role == "assistant" and current_chat:
            current_chat["conversation"].append(
                {"role": "assistant", "content": convo.content}
            )

    if current_chat:
        history.append(current_chat)

    db.close()
    return {"history": history}


# =========================
# Delete Chat Endpoint
# =========================

@app.delete("/history/{chat_id}")
def delete_chat(chat_id: int, request: Request):

    db: Session = SessionLocal()
    user_id = get_user_id_from_token(request, db)

    if not user_id:
        db.close()
        return {"message": "Unauthorized"}

    user_message = (
        db.query(Conversation)
        .filter(
            Conversation.id == chat_id,
            Conversation.user_id == user_id,
            Conversation.role == "user"
        )
        .first()
    )

    if not user_message:
        db.close()
        return {"message": "Chat not found"}

    assistant_message = (
        db.query(Conversation)
        .filter(
            Conversation.user_id == user_id,
            Conversation.id > chat_id,
            Conversation.role == "assistant"
        )
        .order_by(Conversation.id.asc())
        .first()
    )

    db.delete(user_message)

    if assistant_message:
        db.delete(assistant_message)

    db.commit()
    db.close()

    return {"message": "Chat deleted successfully"}


# =========================
# Analyze Endpoint (FIXED)
# =========================

@app.post("/analyze")
def analyze(data: CodeInput, request: Request):

    db: Session = SessionLocal()
    user_id = get_user_id_from_token(request, db)

    # 🔥 CRITICAL FIX
    if not user_id:
        db.close()
        return {"error": "Unauthorized - Please login again"}

    try:

        # SOLVE MODE
        if data.user_code.strip() == "":

            prompt = build_prompt(
                problem_title=data.problem_title,
                problem_description=data.problem_description,
                user_code=data.user_code,
                analysis={},
                complexity="Unknown",
                execution={}
            )

            llm_response = ask_llm(prompt)

            db.add(Conversation(
                user_id=user_id,
                role="user",
                content=data.problem_title
            ))

            db.add(Conversation(
                user_id=user_id,
                role="assistant",
                content=llm_response
            ))

            db.commit()

            return {
                "mode": "solve",
                "problem": data.problem_title,
                "explanation": llm_response
            }

        # DEBUG MODE
        else:

            analysis = analyze_code(data.user_code)
            execution = run_code(data.user_code)

            prompt = build_prompt(
                problem_title=data.problem_title,
                problem_description=data.problem_description,
                user_code=data.user_code,
                analysis=analysis,
                complexity="Unknown",
                execution=execution
            )

            llm_response = ask_llm(prompt)

            db.add(Conversation(
                user_id=user_id,
                role="user",
                content=data.problem_title
            ))

            db.add(Conversation(
                user_id=user_id,
                role="assistant",
                content=llm_response
            ))

            db.commit()

            return {
                "mode": "debug",
                "problem": data.problem_title,
                "analysis": analysis,
                "execution": execution,
                "explanation": llm_response
            }

    finally:
        db.close()