import os
from sqlalchemy import create_engine, Column, String, DateTime, Boolean, Integer, Text, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime
import uuid

DB_PATH = os.environ.get("DATABASE_URL", "sqlite:///./route53.db")
DATABASE_URL = DB_PATH if DB_PATH.startswith("sqlite") else f"sqlite:///{DB_PATH}"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class User(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    username = Column(String, unique=True, nullable=False)
    email = Column(String, unique=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    hosted_zones = relationship("HostedZone", back_populates="owner", cascade="all, delete-orphan")


class HostedZone(Base):
    __tablename__ = "hosted_zones"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, nullable=False)
    type = Column(String, default="Public")  # Public / Private
    comment = Column(Text, default="")
    record_count = Column(Integer, default=2)
    owner_id = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    owner = relationship("User", back_populates="hosted_zones")
    records = relationship("DNSRecord", back_populates="hosted_zone", cascade="all, delete-orphan")


class DNSRecord(Base):
    __tablename__ = "dns_records"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    hosted_zone_id = Column(String, ForeignKey("hosted_zones.id"), nullable=False)
    name = Column(String, nullable=False)
    type = Column(String, nullable=False)
    ttl = Column(Integer, nullable=True)
    routing_policy = Column(String, default="Simple")
    alias = Column(Boolean, default=False)
    value = Column(Text, nullable=False)  # newline-separated for multi-value
    created_at = Column(DateTime, default=datetime.utcnow)
    hosted_zone = relationship("HostedZone", back_populates="records")


def init_db():
    Base.metadata.create_all(bind=engine)
