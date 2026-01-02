import psycopg2
import os
from contextlib import contextmanager
from dotenv import load_dotenv
from pgvector.psycopg2 import register_vector

load_dotenv()
### Database connection string
DATABASE_URL = os.getenv("DATABASE_URL")


@contextmanager
def get_db_cursor():
    """
    Thread-safe database cursor context manager.
    Her request için ayrı connection ve cursor oluşturur.
    """
    conn = None
    cur = None
    try:
        conn = psycopg2.connect(DATABASE_URL)
        register_vector(conn)
        cur = conn.cursor()
        yield cur
        conn.commit()
    except Exception as e:
        if conn:
            conn.rollback()
        raise e
    finally:
        if cur:
            cur.close()
        if conn:
            conn.close()
