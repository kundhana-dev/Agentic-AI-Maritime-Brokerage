
import json
import sqlite3

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db, get_connection
from app.auth import router as auth_router
from app.models import RouteRequest, QuotationRequest, QuotationSaveRequest
from app.agents.route_agent import RouteAgent
from app.services.quotation_service import QuotationService
from app.admin import router as admin_router


app = FastAPI(
    title="MaritimeIQ API",
    description="AI-powered maritime freight pricing and route optimization platform",
    version="1.0.0"
)


# Initialize SQLite database
init_db()

app.include_router(auth_router)
app.include_router(admin_router)


# Allow communication with React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Initialize agents and services
route_agent = RouteAgent()
quotation_service = QuotationService()


@app.get("/")
def home():
    return {
        "message": "MaritimeIQ API is running successfully",
        "project": "Agentic AI for Maritime Freight Pricing and Route Optimization",
        "milestone": "Milestone 1 - Route Intelligence"
    }


# Get unique origin and destination ports
@app.get("/api/routes/ports")
def get_ports():
    return route_agent.get_ports()


# Get route dataset summary
@app.get("/api/routes/summary")
def get_dataset_summary():
    return route_agent.get_dataset_summary()


# Analyze and recommend maritime routes
@app.post("/api/routes/analyze")
def analyze_route(request: RouteRequest):

    result = route_agent.analyze_route(
        origin=request.origin,
        destination=request.destination,
        cargo_type=request.cargo_type,
        containers=request.containers
    )

    return result


# Generate a freight quotation
@app.post("/api/quotations/generate")
def generate_quotation(request: QuotationRequest):

    result = quotation_service.generate_quotation(
        origin=request.origin,
        destination=request.destination,
        cargo_type=request.cargo_type,
        containers=request.containers,
        selected_route_id=request.selected_route_id
    )

    return result


# Save a customer quotation with their selected route
@app.post("/api/quotations")
def save_quotation(request: QuotationSaveRequest):

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute(
            """
            INSERT INTO quotations
            (
                user_id,
                origin,
                destination,
                cargo_type,
                containers,
                route_result,
                selected_option,
                status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
            """,
            (
                request.user_id,
                request.origin,
                request.destination,
                request.cargo_type,
                request.containers,
                json.dumps(request.route_result),
                request.selected_option
            )
        )

        connection.commit()

        return {
            "message": "Quotation submitted successfully",
            "quotation_id": cursor.lastrowid,
            "selected_option": request.selected_option,
            "status": "pending"
        }

    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=404,
            detail="Customer account not found"
        )

    finally:
        connection.close()


# Get quotations for a particular customer
@app.get("/api/quotations/{user_id}")
def get_customer_quotations(user_id: int):

    connection = get_connection()

    try:
        rows = connection.execute(
            """
            SELECT *
            FROM quotations
            WHERE user_id = ?
            ORDER BY created_at DESC
            """,
            (user_id,)
        ).fetchall()

        quotations = []

        for row in rows:
            quotation = dict(row)

            quotation["route_result"] = json.loads(
                quotation["route_result"]
            )

            quotations.append(quotation)

        return quotations

    finally:
        connection.close()
