from sqlalchemy import Column, Integer, String, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
from datetime import datetime


# =========================
# User Model
# =========================

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(150), unique=True, index=True, nullable=False)
    password = Column(String(255), nullable=True)  # allow null for Google login

    # Relationship to conversations
    conversations = relationship("Conversation", back_populates="user")


# =========================
# Attempt Model (UNCHANGED)
# =========================

class Attempt(Base):
    __tablename__ = "attempts"

    id = Column(Integer, primary_key=True, index=True)
    problem_title = Column(String(200), nullable=False)
    mode = Column(String(50), nullable=False)
    performance_score = Column(Integer, nullable=True)
    skill_level = Column(String(50), nullable=True)
    judge_status = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


# =========================
# Conversation Model (NEW)
# =========================

class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    role = Column(String(20), nullable=False)  # "user" or "assistant"
    content = Column(Text, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationship back to user
    user = relationship("User", back_populates="conversations")