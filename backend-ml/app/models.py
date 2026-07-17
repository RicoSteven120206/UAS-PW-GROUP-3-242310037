from sqlalchemy import Column, BigInteger, Integer, String, Enum, DateTime
from app.config import Base

class UserInteraction(Base):
    __tablename__ = "user_interactions"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(BigInteger, nullable=False)
    content_id = Column(BigInteger, nullable=False)
    rating = Column(Integer, nullable=False)
    interaction_type = Column(Enum('view', 'like', 'complete'), nullable=False)
    created_at = Column(DateTime)