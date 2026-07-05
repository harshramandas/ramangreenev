from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header, Query, Request, UploadFile, File, Form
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
import logging
import re
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr, field_validator
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone
import boto3
import shutil

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

s3 = boto3.client(
    "s3",
    aws_access_key_id=os.environ["AWS_ACCESS_KEY_ID"],
    aws_secret_access_key=os.environ["AWS_SECRET_ACCESS_KEY"],
    region_name=os.environ["AWS_REGION"],
)

S3_BUCKET = os.environ["S3_BUCKET"]
CDN_URL = os.environ["CDN_URL"]
AWS_REGION = os.environ["AWS_REGION"]
S3_BASE_URL = f"https://{S3_BUCKET}.s3.{AWS_REGION}.amazonaws.com"
UPLOAD_DIR = Path("models")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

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
    image_key: Optional[str] = None
    description: Optional[str] = None
    active: bool = True


class VehicleModelCreate(VehicleModelBase):
    pass


class VehicleModelUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=80)
    category: Optional[str] = Field(default=None, min_length=1, max_length=60)
    tint: Optional[str] = Field(default=None, pattern=r"^#[0-9a-fA-F]{3,8}$")
    accent: Optional[str] = Field(default=None, pattern=r"^#[0-9a-fA-F]{3,8}$")
    image_url: Optional[str] = Field(default=None, min_length=4, max_length=1500)
    image_key: Optional[str] = None
    active: Optional[bool] = None
    description: Optional[str] = None


class VehicleModel(VehicleModelBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    position: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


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
async def admin_create_model(
    name: str = Form(...),
    category: str = Form(...),
    tint: str = Form(...),
    accent: str = Form(...),
    active: bool = Form(True),
    description: str | None = Form(None),
    image: UploadFile = File(...),
):
    # -----------------------------
    # Validate image
    # -----------------------------
    if not image.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400,
            detail="Only image files are allowed",
        )

    ALLOWED = {"jpg", "jpeg", "png", "webp", "gif"}

    if "." not in image.filename:
        raise HTTPException(
            status_code=400,
            detail="Invalid filename",
        )

    ext = image.filename.rsplit(".", 1)[1].lower()

    if ext not in ALLOWED:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image format",
        )

    # -----------------------------
    # Upload image to S3
    # -----------------------------
    now = datetime.now(timezone.utc)

    key = (
        f"models/"
        f"{now.year}/"
        f"{now.month:02d}/"
        f"{uuid.uuid4()}.{ext}"
    )

    try:
        s3.upload_fileobj(
            image.file,
            S3_BUCKET,
            key,
            ExtraArgs={
                "ContentType": image.content_type,
            },
        )

    except Exception:
        logger.exception("S3 upload failed")
        raise HTTPException(
            status_code=500,
            detail="Image upload failed",
        )

    image_url = f"{S3_BASE_URL}/{key}"

    # -----------------------------
    # Append to end
    # -----------------------------
    max_pos = 0

    async for row in (
        db.vehicle_models.find({}, {"position": 1})
        .sort("position", -1)
        .limit(1)
    ):
        max_pos = int(row.get("position", 0))

    model = VehicleModel(
        name=name,
        category=category,
        tint=tint,
        accent=accent,
        image_url=image_url,
        image_key=key,
        description=description,
        active=active,
        position=max_pos + 1,
    )

    doc = model.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()

    await db.vehicle_models.insert_one(doc)

    return model

@api_router.patch(
    "/admin/models/{model_id}",
    response_model=VehicleModel,
    dependencies=[Depends(require_admin)],
)
async def admin_update_model(
    model_id: str,
    name: str | None = Form(None),
    category: str | None = Form(None),
    tint: str | None = Form(None),
    accent: str | None = Form(None),
    active: bool | None = Form(None),
    description: str | None = Form(None),
    image: UploadFile | None = File(None),
):
    model = await db.vehicle_models.find_one({"id": model_id})

    if not model:
        raise HTTPException(
            status_code=404,
            detail="Model not found",
        )

    update_data = {}

    if name is not None:
        update_data["name"] = name

    if category is not None:
        update_data["category"] = category

    if tint is not None:
        update_data["tint"] = tint

    if accent is not None:
        update_data["accent"] = accent

    if active is not None:
        update_data["active"] = active

    if description is not None:
        update_data["description"] = description

    if image:
        if not image.content_type.startswith("image/"):
            raise HTTPException(
                status_code=400,
                detail="Only image files are allowed",
            )

        ALLOWED = {"jpg", "jpeg", "png", "webp", "gif"}

        if "." not in image.filename:
            raise HTTPException(
                status_code=400,
                detail="Invalid filename",
            )

        ext = image.filename.rsplit(".", 1)[1].lower()

        if ext not in ALLOWED:
            raise HTTPException(
                status_code=400,
                detail="Unsupported image format",
            )

        old_key = model.get("image_key")

        if not old_key:
            image_url = model.get("image_url", "")
            prefix = f"{S3_BASE_URL}/"

            if image_url.startswith(prefix):
                old_key = image_url.replace(prefix, "")

        if old_key:
            try:
                s3.delete_object(
                    Bucket=S3_BUCKET,
                    Key=old_key,
                )
            except Exception:
                logger.exception("Failed deleting old S3 image")

        now = datetime.now(timezone.utc)

        key = (
            f"models/"
            f"{now.year}/"
            f"{now.month:02d}/"
            f"{uuid.uuid4()}.{ext}"
        )

        try:
            s3.upload_fileobj(
                image.file,
                S3_BUCKET,
                key,
                ExtraArgs={
                    "ContentType": image.content_type,
                },
            )

        except Exception:
            logger.exception("S3 upload failed")

            raise HTTPException(
                status_code=500,
                detail="Image upload failed",
            )

        update_data["image_url"] = f"{S3_BASE_URL}/{key}"
        update_data["image_key"] = key

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No fields to update",
        )

    result = await db.vehicle_models.find_one_and_update(
        {"id": model_id},
        {"$set": update_data},
        return_document=True,
        projection={"_id": 0},
    )

    if isinstance(result.get("created_at"), str):
        result["created_at"] = datetime.fromisoformat(result["created_at"])

    return VehicleModel(**result)

@api_router.delete(
    "/admin/models/{model_id}",
    dependencies=[Depends(require_admin)],
)
async def admin_delete_model(model_id: str):
    model = await db.vehicle_models.find_one({"id": model_id})

    if not model:
        raise HTTPException(
            status_code=404,
            detail="Model not found",
        )

    key = model.get("image_key")

    if not key:
        image_url = model.get("image_url", "")
        prefix = f"{S3_BASE_URL}/"

        if image_url.startswith(prefix):
            key = image_url.replace(prefix, "")

    if key:
        try:
            s3.delete_object(
                Bucket=S3_BUCKET,
                Key=key,
            )
        except Exception:
            logger.exception("Failed deleting S3 image")

    result = await db.vehicle_models.delete_one(
        {"id": model_id}
    )

    if result.deleted_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Model not found",
        )

    return {
        "deleted": 1,
    }


@api_router.post(
    "/admin/models/reorder",
    dependencies=[Depends(require_admin)],
)
async def admin_reorder_models(payload: ReorderPayload):
    for idx, model_id in enumerate(payload.ids):
        await db.vehicle_models.update_one(
            {"id": model_id},
            {
                "$set": {
                    "position": idx,
                }
            },
        )

    return {
        "reordered": len(payload.ids),
    }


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
