from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db, HostedZone, DNSRecord
from auth import get_current_user
from schemas import HostedZoneCreate, HostedZoneUpdate, HostedZoneResponse, PaginatedZones
from datetime import datetime
import uuid

router = APIRouter(prefix="/api/hosted-zones", tags=["hosted-zones"])


def _ensure_default_records(db: Session, zone: HostedZone):
    """Create default NS and SOA records for a new zone."""
    zone_name = zone.name.rstrip(".")
    records = [
        DNSRecord(
            id=str(uuid.uuid4()),
            hosted_zone_id=zone.id,
            name=zone_name + ".",
            type="NS",
            ttl=172800,
            routing_policy="Simple",
            alias=False,
            value="\n".join([
                f"ns-1.awsdns-1.com.",
                f"ns-2.awsdns-2.net.",
                f"ns-3.awsdns-3.org.",
                f"ns-4.awsdns-4.co.uk.",
            ]),
        ),
        DNSRecord(
            id=str(uuid.uuid4()),
            hosted_zone_id=zone.id,
            name=zone_name + ".",
            type="SOA",
            ttl=900,
            routing_policy="Simple",
            alias=False,
            value=f"ns-1.awsdns-1.com. awsdns-hostmaster.amazon.com. 1 7200 900 1209600 86400",
        ),
    ]
    db.add_all(records)


@router.get("", response_model=PaginatedZones)
def list_zones(
    search: str = Query("", alias="search"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(HostedZone).filter(HostedZone.owner_id == current_user.id)
    if search:
        q = q.filter(HostedZone.name.ilike(f"%{search}%"))
    total = q.count()
    items = q.order_by(HostedZone.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.post("", response_model=HostedZoneResponse, status_code=201)
def create_zone(body: HostedZoneCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    name = body.name.rstrip(".") + "."
    if db.query(HostedZone).filter(HostedZone.name == name, HostedZone.owner_id == current_user.id).first():
        raise HTTPException(status_code=400, detail="Hosted zone with this name already exists")
    zone = HostedZone(id=str(uuid.uuid4()), name=name, type=body.type, comment=body.comment or "", owner_id=current_user.id, record_count=2)
    db.add(zone)
    db.flush()
    _ensure_default_records(db, zone)
    db.commit()
    db.refresh(zone)
    return zone


@router.get("/{zone_id}", response_model=HostedZoneResponse)
def get_zone(zone_id: str, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    zone = db.query(HostedZone).filter(HostedZone.id == zone_id, HostedZone.owner_id == current_user.id).first()
    if not zone:
        raise HTTPException(status_code=404, detail="Hosted zone not found")
    return zone


@router.put("/{zone_id}", response_model=HostedZoneResponse)
def update_zone(zone_id: str, body: HostedZoneUpdate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    zone = db.query(HostedZone).filter(HostedZone.id == zone_id, HostedZone.owner_id == current_user.id).first()
    if not zone:
        raise HTTPException(status_code=404, detail="Hosted zone not found")
    if body.comment is not None:
        zone.comment = body.comment
    if body.type is not None:
        zone.type = body.type
    db.commit()
    db.refresh(zone)
    return zone


@router.delete("/{zone_id}", status_code=204)
def delete_zone(zone_id: str, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    zone = db.query(HostedZone).filter(HostedZone.id == zone_id, HostedZone.owner_id == current_user.id).first()
    if not zone:
        raise HTTPException(status_code=404, detail="Hosted zone not found")
    db.delete(zone)
    db.commit()
