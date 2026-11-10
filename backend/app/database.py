import logging
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

logger = logging.getLogger(__name__)

def get_engine():
    try:
        engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True)
        with engine.connect() as conn:
            pass
        logger.info(f"Successfully connected to PostgreSQL at {settings.DATABASE_URL}")
        return engine
    except Exception as e:
        logger.warning(f"Could not connect to PostgreSQL: {e}")
        if settings.FALLBACK_SQLITE:
            logger.info("Falling back to SQLite database...")
            return create_engine(
                "sqlite:///./pactarena.db",
                connect_args={"check_same_thread": False}
            )
        raise e

engine = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
