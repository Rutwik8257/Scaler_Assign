from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db, HostedZone, DNSRecord
from auth import get_current_user
from schemas import DNSRecordCreate, DNSRecordUpdate, DNSRecordResponse, PaginatedRecords
import uuid

router = APIRouter(prefix="/api/hosted-zones/{zone_id}/records", tags=["dns-records"])

VALID_TYPES = {"A", "AAAA", "CNAME", "TXT", "MX", "NS", "PTR", "SRV", "CAA", "SOA"}


def _get_zone(zone_id: str, current_user, db: Session) -> HostedZone:
    zone = db.query(HostedZone).filter(HostedZone.id == zone_id, HostedZone.owner_id == current_user.id).first()
    if not zone:
        raise HTTPException(status_code=404, detail="Hosted zone not found")
    return zone


def _sync_record_count(zone: HostedZone, db: Session):
    zone.record_count = db.query(DNSRecord).filter(DNSRecord.hosted_zone_id == zone.id).count()


@router.get("", response_model=PaginatedRecords)
def list_records(
    zone_id: str,
    search: str = Query(""),
    record_type: str = Query(""),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    _get_zone(zone_id, current_user, db)
    q = db.query(DNSRecord).filter(DNSRecord.hosted_zone_id == zone_id)
    if search:
        q = q.filter(DNSRecord.name.ilike(f"%{search}%"))
    if record_type:
        q = q.filter(DNSRecord.type == record_type.upper())
    total = q.count()
    items = q.order_by(DNSRecord.type, DNSRecord.name).offset((page - 1) * page_size).limit(page_size).all()
    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.post("", response_model=DNSRecordResponse, status_code=201)
def create_record(zone_id: str, body: DNSRecordCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    zone = _get_zone(zone_id, current_user, db)
    if body.type.upper() not in VALID_TYPES:
        raise HTTPException(status_code=400, detail=f"Invalid record type: {body.type}")
    record = DNSRecord(
        id=str(uuid.uuid4()),
        hosted_zone_id=zone_id,
        name=body.name,
        type=body.type.upper(),
        ttl=body.ttl,
        routing_policy=body.routing_policy,
        alias=body.alias,
        value=body.value,
    )
    db.add(record)
    _sync_record_count(zone, db)
    db.commit()
    db.refresh(record)
    return record


@router.get("/{record_id}", response_model=DNSRecordResponse)
def get_record(zone_id: str, record_id: str, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    _get_zone(zone_id, current_user, db)
    record = db.query(DNSRecord).filter(DNSRecord.id == record_id, DNSRecord.hosted_zone_id == zone_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    return record


@router.put("/{record_id}", response_model=DNSRecordResponse)
def update_record(zone_id: str, record_id: str, body: DNSRecordUpdate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    _get_zone(zone_id, current_user, db)
    record = db.query(DNSRecord).filter(DNSRecord.id == record_id, DNSRecord.hosted_zone_id == zone_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    for field, val in body.model_dump(exclude_none=True).items():
        setattr(record, field, val)
    db.commit()
    db.refresh(record)
    return record


@router.delete("/{record_id}", status_code=204)
def delete_record(zone_id: str, record_id: str, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    zone = _get_zone(zone_id, current_user, db)
    record = db.query(DNSRecord).filter(DNSRecord.id == record_id, DNSRecord.hosted_zone_id == zone_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    db.delete(record)
    _sync_record_count(zone, db)
    db.commit()
