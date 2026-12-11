
import sqlite3
import os

# Database location: backend/app/data/maritime.db
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
DATABASE_PATH = os.path.join(DATA_DIR, "maritime.db")


def get_connection():
    """Create and return a database connection."""
    os.makedirs(DATA_DIR, exist_ok=True)

    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")

    return connection


def init_db():
    """Create tables and update existing database columns."""

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                country TEXT,
                phone TEXT,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'customer',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS quotations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                origin TEXT NOT NULL,
                destination TEXT NOT NULL,
                cargo_type TEXT NOT NULL,
                containers INTEGER NOT NULL,
                route_result TEXT NOT NULL,
                selected_option TEXT NOT NULL DEFAULT 'balanced',
                status TEXT NOT NULL DEFAULT 'pending',
                admin_note TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                reviewed_at TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        """)

        # Migrate existing quotation tables safely.
        existing_columns = {
            row["name"]
            for row in cursor.execute(
                "PRAGMA table_info(quotations)"
            ).fetchall()
        }

        migrations = {
            "selected_option": (
                "ALTER TABLE quotations "
                "ADD COLUMN selected_option TEXT NOT NULL DEFAULT 'balanced'"
            ),
            "status": (
                "ALTER TABLE quotations "
                "ADD COLUMN status TEXT NOT NULL DEFAULT 'pending'"
            ),
            "admin_note": (
                "ALTER TABLE quotations ADD COLUMN admin_note TEXT"
            ),
            "reviewed_at": (
                "ALTER TABLE quotations ADD COLUMN reviewed_at TIMESTAMP"
            )
        }

        for column, sql in migrations.items():
            if column not in existing_columns:
                cursor.execute(sql)

        connection.commit()
        print("Database and tables created/updated successfully!")

    finally:
        connection.close()
