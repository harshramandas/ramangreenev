from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header, Query
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import io
import csv
import logging
import re
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr, field_validator
from typing import List, Optional
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="Raman Green EV API")

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# ---------- Models ----------
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class StatusCheckCreate(BaseModel):
    client_name: str


class ContactInquiryCreate(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    phone: Optional[str] = Field(default=None, max_length=20)
    message: str = Field(min_length=5, max_length=2000)
    interested_model: Optional[str] = Field(default=None, max_length=80)

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v):
        if v is None or v == "":
            return None
        if not re.match(r"^[+0-9\s\-()]{6,20}$", v):
            raise ValueError("Invalid phone format")
        return v


class ContactInquiry(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    phone: Optional[str] = None
    message: str
    interested_model: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ---------- Routes ----------
@api_router.get("/")
async def root():
    return {"message": "Raman Green EV API is running"}


@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_obj = StatusCheck(**input.model_dump())
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    await db.status_checks.insert_one(doc)
    return status_obj


@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])
    return status_checks


@api_router.post("/contact", response_model=ContactInquiry)
async def create_contact_inquiry(payload: ContactInquiryCreate):
    inquiry = ContactInquiry(**payload.model_dump())
    doc = inquiry.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    try:
        await db.contact_inquiries.insert_one(doc)
    except Exception:
        logger.exception("Failed to persist contact inquiry")
        raise HTTPException(status_code=500, detail="Could not save inquiry")
    return inquiry


@api_router.get("/contact", response_model=List[ContactInquiry])
async def list_contact_inquiries(limit: int = 100):
    limit = max(1, min(limit, 500))
    items = await db.contact_inquiries.find({}, {"_id": 0}).sort("created_at", -1).to_list(limit)
    for it in items:
        if isinstance(it.get('created_at'), str):
            it['created_at'] = datetime.fromisoformat(it['created_at'])
    return items


# ---------- Admin ----------
ADMIN_PASSCODE = os.environ.get("ADMIN_PASSCODE", "")


async def require_admin(authorization: Optional[str] = Header(default=None)):
    if not ADMIN_PASSCODE:
        raise HTTPException(status_code=503, detail="Admin passcode not configured")
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Missing bearer token")
    token = authorization.split(" ", 1)[1].strip()
    if token != ADMIN_PASSCODE:
        raise HTTPException(status_code=401, detail="Invalid passcode")
    return True


@api_router.get(
    "/admin/inquiries",
    dependencies=[Depends(require_admin)],
)
async def admin_list_inquiries(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    q: Optional[str] = None,
):
    """Paginated + searchable list of inquiries.

    Returns { items, total, page, page_size, total_pages }.
    """
    mongo_filter = _build_search_filter(q)
    total = await db.contact_inquiries.count_documents(mongo_filter)
    skip = (page - 1) * page_size
    cursor = (
        db.contact_inquiries.find(mongo_filter, {"_id": 0})
        .sort("created_at", -1)
        .skip(skip)
        .limit(page_size)
    )
    items = await cursor.to_list(page_size)
    for it in items:
        if isinstance(it.get("created_at"), str):
            it["created_at"] = datetime.fromisoformat(it["created_at"])
    total_pages = max(1, (total + page_size - 1) // page_size) if total else 0
    return {
        "items": [ContactInquiry(**it).model_dump(mode="json") for it in items],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def _build_search_filter(q: Optional[str]) -> dict:
    if not q or not q.strip():
        return {}
    esc = re.escape(q.strip())
    rx = {"$regex": esc, "$options": "i"}
    return {
        "$or": [
            {"name": rx},
            {"email": rx},
            {"phone": rx},
            {"message": rx},
            {"interested_model": rx},
        ]
    }


@api_router.get(
    "/admin/inquiries/export.csv",
    dependencies=[Depends(require_admin)],
)
async def admin_export_inquiries_csv(q: Optional[str] = None):
    mongo_filter = _build_search_filter(q)
    cursor = (
        db.contact_inquiries.find(mongo_filter, {"_id": 0}).sort("created_at", -1)
    )
    items = await cursor.to_list(100000)

    def _iter_csv():
        buffer = io.StringIO()
        writer = csv.writer(buffer)
        writer.writerow(
            [
                "Created At (UTC)",
                "Name",
                "Email",
                "Phone",
                "Interested Model",
                "Message",
                "ID",
            ]
        )
        yield buffer.getvalue()
        buffer.seek(0)
        buffer.truncate(0)
        for it in items:
            created = it.get("created_at") or ""
            writer.writerow(
                [
                    created,
                    it.get("name", ""),
                    it.get("email", ""),
                    it.get("phone", "") or "",
                    it.get("interested_model", "") or "",
                    (it.get("message", "") or "").replace("\r\n", "\n"),
                    it.get("id", ""),
                ]
            )
            yield buffer.getvalue()
            buffer.seek(0)
            buffer.truncate(0)

    filename = f"raman-green-ev-inquiries-{datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S')}.csv"
    return StreamingResponse(
        _iter_csv(),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
