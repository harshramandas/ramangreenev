from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header, Query, Request, UploadFile, File
from fastapi.responses import StreamingResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import io
import csv
import uuid as uuid_lib
import logging
import re
import bleach
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr, field_validator
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Rate limiter (per client IP; uses X-Forwarded-For via get_remote_address)
limiter = Limiter(key_func=get_remote_address, default_limits=[])

# Create the main app
app = FastAPI(title="Raman Green EV API")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

api_router = APIRouter(prefix="/api")

InquiryStatus = Literal["new", "contacted", "converted"]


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
    status: InquiryStatus = "new"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class InquiryStatusUpdate(BaseModel):
    status: InquiryStatus


class BulkDelete(BaseModel):
    ids: List[str] = Field(min_length=1, max_length=500)


class VehicleModelBase(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    category: str = Field(min_length=1, max_length=60)
    tint: str = Field(pattern=r"^#[0-9a-fA-F]{3,8}$")
    accent: str = Field(pattern=r"^#[0-9a-fA-F]{3,8}$")
    image_url: str = Field(min_length=4, max_length=1500)
    active: bool = True
    specs_html: Optional[str] = Field(default="", max_length=50000)


class VehicleModelCreate(VehicleModelBase):
    pass


class VehicleModelUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=80)
    category: Optional[str] = Field(default=None, min_length=1, max_length=60)
    tint: Optional[str] = Field(default=None, pattern=r"^#[0-9a-fA-F]{3,8}$")
    accent: Optional[str] = Field(default=None, pattern=r"^#[0-9a-fA-F]{3,8}$")
    image_url: Optional[str] = Field(default=None, min_length=4, max_length=1500)
    active: Optional[bool] = None
    specs_html: Optional[str] = Field(default=None, max_length=50000)


class VehicleModel(VehicleModelBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    position: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# Allow-list of HTML tags/attributes for the specs rich-text field.
ALLOWED_TAGS = [
    "p", "br", "strong", "em", "u", "s", "ul", "ol", "li", "blockquote",
    "h1", "h2", "h3", "h4", "h5", "h6", "a", "code", "pre", "hr",
]
ALLOWED_ATTRS = {"a": ["href", "title", "target", "rel"]}


def sanitize_specs_html(html: Optional[str]) -> str:
    if not html:
        return ""
    cleaned = bleach.clean(
        html,
        tags=ALLOWED_TAGS,
        attributes=ALLOWED_ATTRS,
        protocols=["http", "https", "mailto"],
        strip=True,
    )
    return cleaned


class ReorderPayload(BaseModel):
    ids: List[str] = Field(min_length=1, max_length=500)


# ---------- Public routes ----------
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
@limiter.limit("5/hour")
async def create_contact_inquiry(request: Request, payload: ContactInquiryCreate):
    inquiry = ContactInquiry(**payload.model_dump())
    doc = inquiry.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    try:
        await db.contact_inquiries.insert_one(doc)
    except Exception:
        logger.exception("Failed to persist contact inquiry")
        raise HTTPException(status_code=500, detail="Could not save inquiry")
    return inquiry


@api_router.get("/models", response_model=List[VehicleModel])
async def public_list_models():
    items = await (
        db.vehicle_models.find({"active": True}, {"_id": 0})
        .sort("position", 1)
        .to_list(500)
    )
    for it in items:
        if isinstance(it.get('created_at'), str):
            it['created_at'] = datetime.fromisoformat(it['created_at'])
    return items


@api_router.get("/models/{model_id}", response_model=VehicleModel)
async def public_get_model(model_id: str):
    doc = await db.vehicle_models.find_one(
        {"id": model_id, "active": True}, {"_id": 0}
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Model not found")
    if isinstance(doc.get('created_at'), str):
        doc['created_at'] = datetime.fromisoformat(doc['created_at'])
    return VehicleModel(**doc)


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


def _build_inquiry_filter(
    q: Optional[str],
    status: Optional[str],
    date_from: Optional[str],
    date_to: Optional[str],
) -> dict:
    conditions: List[dict] = []
    if q and q.strip():
        esc = re.escape(q.strip())
        rx = {"$regex": esc, "$options": "i"}
        conditions.append(
            {
                "$or": [
                    {"name": rx},
                    {"email": rx},
                    {"phone": rx},
                    {"message": rx},
                    {"interested_model": rx},
                ]
            }
        )
    if status and status in ("new", "contacted", "converted"):
        conditions.append({"status": status})
    if date_from or date_to:
        # created_at is stored as ISO 8601 string; ISO string comparison is
        # chronologically correct when both operands are UTC + same format.
        range_filter = {}
        if date_from:
            range_filter["$gte"] = date_from
        if date_to:
            range_filter["$lte"] = date_to
        conditions.append({"created_at": range_filter})
    if not conditions:
        return {}
    if len(conditions) == 1:
        return conditions[0]
    return {"$and": conditions}


@api_router.get("/admin/inquiries", dependencies=[Depends(require_admin)])
async def admin_list_inquiries(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    q: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[str] = Query(default=None, description="ISO 8601 lower bound"),
    date_to: Optional[str] = Query(default=None, description="ISO 8601 upper bound"),
):
    mongo_filter = _build_inquiry_filter(q, status, date_from, date_to)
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
        if isinstance(it.get('created_at'), str):
            it['created_at'] = datetime.fromisoformat(it['created_at'])
        it.setdefault('status', 'new')

    # status counts (unfiltered by status but respecting other filters)
    status_only_filter = _build_inquiry_filter(q, None, date_from, date_to)
    pipeline = [
        {"$match": status_only_filter} if status_only_filter else {"$match": {}},
        {"$group": {"_id": "$status", "count": {"$sum": 1}}},
    ]
    counts = {"new": 0, "contacted": 0, "converted": 0, "all": 0}
    async for row in db.contact_inquiries.aggregate(pipeline):
        key = row.get("_id") or "new"
        counts[key] = row.get("count", 0)
        counts["all"] += row.get("count", 0)

    total_pages = max(1, (total + page_size - 1) // page_size) if total else 0
    return {
        "items": [ContactInquiry(**it).model_dump(mode="json") for it in items],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
        "counts": counts,
    }


@api_router.patch(
    "/admin/inquiries/{inquiry_id}",
    response_model=ContactInquiry,
    dependencies=[Depends(require_admin)],
)
async def admin_update_inquiry_status(inquiry_id: str, payload: InquiryStatusUpdate):
    result = await db.contact_inquiries.find_one_and_update(
        {"id": inquiry_id},
        {"$set": {"status": payload.status}},
        return_document=True,
        projection={"_id": 0},
    )
    if not result:
        raise HTTPException(status_code=404, detail="Inquiry not found")
    if isinstance(result.get('created_at'), str):
        result['created_at'] = datetime.fromisoformat(result['created_at'])
    result.setdefault('status', 'new')
    return ContactInquiry(**result)


@api_router.delete(
    "/admin/inquiries/{inquiry_id}",
    dependencies=[Depends(require_admin)],
)
async def admin_delete_inquiry(inquiry_id: str):
    result = await db.contact_inquiries.delete_one({"id": inquiry_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Inquiry not found")
    return {"deleted": 1}


@api_router.post(
    "/admin/inquiries/bulk-delete",
    dependencies=[Depends(require_admin)],
)
async def admin_bulk_delete_inquiries(payload: BulkDelete):
    result = await db.contact_inquiries.delete_many({"id": {"$in": payload.ids}})
    return {"deleted": result.deleted_count}


@api_router.get(
    "/admin/inquiries/export.csv",
    dependencies=[Depends(require_admin)],
)
async def admin_export_inquiries_csv(
    q: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
):
    mongo_filter = _build_inquiry_filter(q, status, date_from, date_to)
    cursor = db.contact_inquiries.find(mongo_filter, {"_id": 0}).sort("created_at", -1)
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
                "Status",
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
                    it.get("status", "new"),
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


# ---------- Models CRUD (admin) ----------
@api_router.get(
    "/admin/models",
    response_model=List[VehicleModel],
    dependencies=[Depends(require_admin)],
)
async def admin_list_models():
    items = await (
        db.vehicle_models.find({}, {"_id": 0}).sort("position", 1).to_list(500)
    )
    for it in items:
        if isinstance(it.get('created_at'), str):
            it['created_at'] = datetime.fromisoformat(it['created_at'])
    return items


@api_router.post(
    "/admin/models",
    response_model=VehicleModel,
    dependencies=[Depends(require_admin)],
)
async def admin_create_model(payload: VehicleModelCreate):
    # Append to end
    max_pos = 0
    async for row in db.vehicle_models.find({}, {"position": 1}).sort("position", -1).limit(1):
        max_pos = int(row.get("position", 0))
    data = payload.model_dump()
    data["specs_html"] = sanitize_specs_html(data.get("specs_html"))
    model = VehicleModel(**data, position=max_pos + 1)
    doc = model.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.vehicle_models.insert_one(doc)
    return model


@api_router.patch(
    "/admin/models/{model_id}",
    response_model=VehicleModel,
    dependencies=[Depends(require_admin)],
)
async def admin_update_model(model_id: str, payload: VehicleModelUpdate):
    update_data = {k: v for k, v in payload.model_dump(exclude_unset=True).items()}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    if "specs_html" in update_data:
        update_data["specs_html"] = sanitize_specs_html(update_data["specs_html"])
    result = await db.vehicle_models.find_one_and_update(
        {"id": model_id},
        {"$set": update_data},
        return_document=True,
        projection={"_id": 0},
    )
    if not result:
        raise HTTPException(status_code=404, detail="Model not found")
    if isinstance(result.get('created_at'), str):
        result['created_at'] = datetime.fromisoformat(result['created_at'])
    return VehicleModel(**result)


@api_router.delete(
    "/admin/models/{model_id}",
    dependencies=[Depends(require_admin)],
)
async def admin_delete_model(model_id: str):
    result = await db.vehicle_models.delete_one({"id": model_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Model not found")
    return {"deleted": 1}


@api_router.post(
    "/admin/models/reorder",
    dependencies=[Depends(require_admin)],
)
async def admin_reorder_models(payload: ReorderPayload):
    for idx, model_id in enumerate(payload.ids):
        await db.vehicle_models.update_one(
            {"id": model_id}, {"$set": {"position": idx}}
        )
    return {"reordered": len(payload.ids)}


# ---------- File upload (S3) ----------
def _s3_config():
    return {
        "access_key": os.environ.get("AWS_ACCESS_KEY_ID", "").strip(),
        "secret_key": os.environ.get("AWS_SECRET_ACCESS_KEY", "").strip(),
        "bucket": os.environ.get("AWS_S3_BUCKET", "").strip(),
        "region": os.environ.get("AWS_S3_REGION", "").strip() or "us-east-1",
        "public_url_prefix": os.environ.get("AWS_S3_PUBLIC_URL_PREFIX", "").strip(),
    }


def _s3_configured(cfg: Optional[dict] = None) -> bool:
    cfg = cfg or _s3_config()
    return bool(cfg["access_key"] and cfg["secret_key"] and cfg["bucket"])


ALLOWED_UPLOAD_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024


@api_router.get(
    "/admin/upload/config",
    dependencies=[Depends(require_admin)],
)
async def admin_upload_config():
    """Returns whether file-upload is configured. Frontend uses this
    to decide whether to show the 'Upload from computer' button."""
    return {
        "s3_enabled": _s3_configured(),
        "max_bytes": MAX_UPLOAD_BYTES,
        "allowed_types": sorted(ALLOWED_UPLOAD_TYPES),
    }


@api_router.post(
    "/admin/models/upload",
    dependencies=[Depends(require_admin)],
)
async def admin_upload_model_image(file: UploadFile = File(...)):
    cfg = _s3_config()
    if not _s3_configured(cfg):
        raise HTTPException(
            status_code=503,
            detail=(
                "File upload is not configured. Set AWS_ACCESS_KEY_ID, "
                "AWS_SECRET_ACCESS_KEY, AWS_S3_BUCKET (and optionally "
                "AWS_S3_REGION, AWS_S3_PUBLIC_URL_PREFIX) in backend/.env "
                "and restart the backend. Until then, paste an image URL."
            ),
        )
    if file.content_type not in ALLOWED_UPLOAD_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type. Allowed: {sorted(ALLOWED_UPLOAD_TYPES)}",
        )

    payload = await file.read()
    if len(payload) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="File exceeds 5MB limit")

    # Lazy import so boto3 is optional at runtime
    try:
        import boto3
        from botocore.exceptions import BotoCoreError, ClientError
    except ImportError:
        raise HTTPException(status_code=500, detail="boto3 not installed on server")

    ext = (file.filename or "").rsplit(".", 1)[-1].lower() or "bin"
    key = f"models/{uuid_lib.uuid4().hex}.{ext}"

    s3 = boto3.client(
        "s3",
        aws_access_key_id=cfg["access_key"],
        aws_secret_access_key=cfg["secret_key"],
        region_name=cfg["region"],
    )
    try:
        s3.put_object(
            Bucket=cfg["bucket"],
            Key=key,
            Body=payload,
            ContentType=file.content_type or "application/octet-stream",
            CacheControl="public, max-age=31536000",
        )
    except (BotoCoreError, ClientError) as e:
        logger.exception("S3 upload failed")
        raise HTTPException(status_code=502, detail=f"S3 upload failed: {e}")

    prefix = cfg["public_url_prefix"] or (
        f"https://{cfg['bucket']}.s3.{cfg['region']}.amazonaws.com"
    )
    url = f"{prefix.rstrip('/')}/{key}"
    return {"url": url, "key": key, "size": len(payload)}


# ---------- Seed default models (idempotent) ----------
DEFAULT_MODELS = [
    {"name": "RGE-01", "category": "Electric Scooter", "tint": "#0d9488", "accent": "#5eead4",
     "image_url": "https://images.unsplash.com/photo-1684938165113-de976f24f6d6?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85"},
    {"name": "RGE-02", "category": "Electric Scooter", "tint": "#b91c1c", "accent": "#fca5a5",
     "image_url": "https://images.unsplash.com/photo-1684938165113-de976f24f6d6?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85"},
    {"name": "RGE-03", "category": "Electric Scooter", "tint": "#1e40af", "accent": "#93c5fd",
     "image_url": "https://images.unsplash.com/photo-1684938165113-de976f24f6d6?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85"},
    {"name": "RGE-04", "category": "Electric Scooter", "tint": "#064e3b", "accent": "#6ee7b7",
     "image_url": "https://images.unsplash.com/photo-1684938165113-de976f24f6d6?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85"},
    {"name": "SX-5 Passenger", "category": "3-Wheeler", "tint": "#eab308", "accent": "#fde68a",
     "image_url": "https://images.pexels.com/photos/11698756/pexels-photo-11698756.jpeg"},
    {"name": "SX-5 Cargo", "category": "3-Wheeler", "tint": "#059669", "accent": "#6ee7b7",
     "image_url": "https://images.pexels.com/photos/11698756/pexels-photo-11698756.jpeg"},
]


@app.on_event("startup")
async def seed_models_on_startup():
    count = await db.vehicle_models.count_documents({})
    if count > 0:
        return
    for idx, m in enumerate(DEFAULT_MODELS):
        model = VehicleModel(**m, active=True, position=idx)
        doc = model.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        await db.vehicle_models.insert_one(doc)
    logger.info("Seeded %d default vehicle models", len(DEFAULT_MODELS))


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
