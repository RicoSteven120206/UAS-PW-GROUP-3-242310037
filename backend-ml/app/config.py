# import os
# from dotenv import load_dotenv
# from sqlalchemy import create_engine
# from sqlalchemy.orm import declarative_base, sessionmaker
# from motor.motor_asyncio import AsyncIOMotorClient

# load_dotenv()

# MYSQL_USER = os.getenv('MYSQL_USER')
# MYSQL_PASSWORD = os.getenv('MYSQL_PASSWORD')
# MYSQL_HOST = os.getenv('MYSQL_HOST', '127.0.0.1')
# MYSQL_PORT = os.getenv('MYSQL_PORT', '3330')
# MYSQL_DATABASE = os.getenv('MYSQL_DATABASE')

# MYSQL_URL = f"mysql+pymysql://{MYSQL_USER}:{MYSQL_PASSWORD}@{MYSQL_HOST}:{MYSQL_PORT}/{MYSQL_DATABASE}"

# engine = create_engine(MYSQL_URL, echo=False)
# SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
# Base = declarative_base()

# MONGO_URI = os.getenv('MONGO_URI')
# mongo_client = AsyncIOMotorClient(MONGO_URI)

# db_name = "apex_studies_mongo" 
# mongo_db = mongo_client[db_name]

"""Konfigurasi aplikasi (dibaca dari environment / .env)."""
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # MySQL
    mysql_host: str = "127.0.0.1"
    mysql_port: int = 3330
    mysql_user: str = "root"
    mysql_password: str = "apexpassword123"
    mysql_db: str = "apex_studies_sql"

    # MongoDB
    mongo_uri: str = "mongodb://127.0.0.1:27050"
    mongo_db: str = "apex_studies_mongo"

    # Security
    ml_api_key: str = ""

    # Bobot interaksi (collaborative)
    weight_view: float = 1.0
    weight_like: float = 3.0
    weight_complete: float = 5.0

    @property
    def mysql_url(self) -> str:
        return (
            f"mysql+pymysql://{self.mysql_user}:{self.mysql_password}"
            f"@{self.mysql_host}:{self.mysql_port}/{self.mysql_db}?charset=utf8mb4"
        )

    @property
    def interaction_weights(self) -> dict:
        return {
            "view": self.weight_view,
            "like": self.weight_like,
            "complete": self.weight_complete,
        }


@lru_cache
def get_settings() -> Settings:
    return Settings()
