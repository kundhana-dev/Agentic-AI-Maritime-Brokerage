
from datetime import datetime

from typing import Literal, Optional
from pydantic import BaseModel

from fastapi import APIRouter, HTTPException
from app.database import get_connection


router = APIRouter(
    prefix="/api/admin",
    tags=["Admin"]
)


class QuotationStatusUpdate(BaseModel):
    status: Literal["approved", "rejected"]
    admin_note: Optional[str] = None


@router.get("/users")
def get_registered_customers():
    connection = get_connection()

    try:
        rows = connection.execute("""
            SELECT
                id, name, country, phone, email, role, created_at
            FROM users
            WHERE role = 'customer'
            ORDER BY created_at DESC
        """).fetchall()

        return {
            "total": len(rows),
            "users": [dict(row) for row in rows]
        }

    finally:
        connection.close()


@router.get("/quotations/summary")
def get_quotation_summary():
    connection = get_connection()

    try:
        row = connection.execute("""
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
                SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved,
                SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected
            FROM quotations
        """).fetchone()

        return {
            "total": row["total"] or 0,
            "pending": row["pending"] or 0,
            "approved": row["approved"] or 0,
            "rejected": row["rejected"] or 0
        }

    finally:
        connection.close()


@router.get("/quotations")
def get_all_quotations():
    connection = get_connection()

    try:
        rows = connection.execute("""
            SELECT
                q.id,
                q.user_id,
                u.name AS customer_name,
                u.email AS customer_email,
                q.origin,
                q.destination,
                q.cargo_type,
                q.containers,
                q.route_result,
                q.selected_option,
                q.status,
                q.admin_note,
                q.created_at,
                q.reviewed_at
            FROM quotations q
            JOIN users u ON q.user_id = u.id
            ORDER BY q.created_at DESC
        """).fetchall()

        return {
            "total": len(rows),
            "quotations": [dict(row) for row in rows]
        }

    finally:
        connection.close()


@router.patch("/quotations/{quotation_id}/status")
def update_quotation_status(
    quotation_id: int,
    request: QuotationStatusUpdate
):
    connection = get_connection()

    try:
        quotation = connection.execute(
            "SELECT id, status FROM quotations WHERE id = ?",
            (quotation_id,)
        ).fetchone()

        if not quotation:
            raise HTTPException(
                status_code=404,
                detail="Quotation not found"
            )

        if quotation["status"] != "pending":
            raise HTTPException(
                status_code=409,
                detail="This quotation has already been reviewed"
            )

        connection.execute("""
            UPDATE quotations
            SET status = ?,
                admin_note = ?,
                reviewed_at = ?
            WHERE id = ?
        """, (
            request.status,
            request.admin_note,
            datetime.now().isoformat(timespec="seconds"),
            quotation_id
        ))

        connection.commit()

        return {
            "message": f"Quotation {request.status} successfully",
            "quotation_id": quotation_id,
            "status": request.status
        }

    finally:
        connection.close()
