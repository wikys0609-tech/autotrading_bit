from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Boolean
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime

DATABASE_URL = "sqlite:///./trade.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class TradeHistory(Base):
    __tablename__ = "trade_history"

    id = Column(Integer, primary_key=True, index=True)
    symbol = Column(String, index=True)
    side = Column(String)  # 'buy' or 'sell'
    price = Column(Float)
    amount = Column(Float)
    timestamp = Column(DateTime, default=datetime.utcnow)
    strategy_votes = Column(String)  # JSON string of votes e.g. "{'RSI': 'buy', 'BB': 'hold'}"
    profit_loss = Column(Float, nullable=True) # For sell orders

class TargetCoins(Base):
    __tablename__ = "target_coins"

    symbol = Column(String, primary_key=True, index=True) # e.g. KRW-BTC
    is_active = Column(Boolean, default=True)
    added_at = Column(DateTime, default=datetime.utcnow)

def init_db():
    Base.metadata.create_all(bind=engine)
