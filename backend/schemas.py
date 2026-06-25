from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime


# Auth
class UserRegister(BaseModel):
    username: str
    email: str
    password: str


class UserLogin(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


# Hosted Zones
class HostedZoneCreate(BaseModel):
    name: str
    type: str = "Public"
    comment: Optional[str] = ""


class HostedZoneUpdate(BaseModel):
    comment: Optional[str] = None
    type: Optional[str] = None


class HostedZoneResponse(BaseModel):
    id: str
    name: str
    type: str
    comment: str
    record_count: int
    created_at: datetime

    class Config:
        from_attributes = True


# DNS Records
class DNSRecordCreate(BaseModel):
    name: str
    type: str
    ttl: Optional[int] = 300
    routing_policy: str = "Simple"
    alias: bool = False
    value: str


class DNSRecordUpdate(BaseModel):
    name: Optional[str] = None
    ttl: Optional[int] = None
    routing_policy: Optional[str] = None
    alias: Optional[bool] = None
    value: Optional[str] = None


class DNSRecordResponse(BaseModel):
    id: str
    hosted_zone_id: str
    name: str
    type: str
    ttl: Optional[int]
    routing_policy: str
    alias: bool
    value: str
    created_at: datetime

    class Config:
        from_attributes = True


class PaginatedZones(BaseModel):
    items: List[HostedZoneResponse]
    total: int
    page: int
    page_size: int


class PaginatedRecords(BaseModel):
    items: List[DNSRecordResponse]
    total: int
    page: int
    page_size: int
