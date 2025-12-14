from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from database import SessionLocal, engine, Base, TargetCoins, TradeHistory, init_db
from pydantic import BaseModel
from typing import List
import threading
import time
import logging
from trader import Trader
from backtester import Backtester
import config

# Initialize DB
init_db()

app = FastAPI()

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Pydantic Models
class CoinBase(BaseModel):
    symbol: str

class Coin(CoinBase):
    is_active: bool
    class Config:
        orm_mode = True

class Trade(BaseModel):
    id: int
    symbol: str
    side: str
    price: float
    amount: float
    timestamp: str
    strategy_votes: str
    class Config:
        orm_mode = True

class BacktestRequest(BaseModel):
    symbol: str
    timeframe: str = '15m'
    limit: int = 200

# API Endpoints
@app.get("/api/coins", response_model=List[Coin])
def read_coins(db: Session = Depends(get_db)):
    return db.query(TargetCoins).all()

@app.post("/api/coins", response_model=Coin)
def create_coin(coin: CoinBase, db: Session = Depends(get_db)):
    db_coin = db.query(TargetCoins).filter(TargetCoins.symbol == coin.symbol).first()
    if db_coin:
        raise HTTPException(status_code=400, detail="Coin already exists")
    new_coin = TargetCoins(symbol=coin.symbol)
    db.add(new_coin)
    db.commit()
    db.refresh(new_coin)
    return new_coin

@app.delete("/api/coins/{symbol}")
def delete_coin(symbol: str, db: Session = Depends(get_db)):
    db_coin = db.query(TargetCoins).filter(TargetCoins.symbol == symbol).first()
    if not db_coin:
        raise HTTPException(status_code=404, detail="Coin not found")
    db.delete(db_coin)
    db.commit()
    return {"ok": True}

@app.get("/api/history", response_model=List[Trade])
def read_history(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    trades = db.query(TradeHistory).order_by(TradeHistory.timestamp.desc()).offset(skip).limit(limit).all()
    # Convert datetime to string for JSON
    for t in trades:
        t.timestamp = t.timestamp.isoformat()
    return trades

@app.post("/api/backtest")
def run_backtest(req: BacktestRequest):
    try:
        tester = Backtester(req.symbol, initial_balance=1000000) # Default 1M KRW
        # Fetch data
        df = tester.fetch_historical_data(req.timeframe, req.limit)
        if df is None or df.empty:
            raise HTTPException(status_code=404, detail="No data found")
            
        # Run backtest
        trades = tester.run()
        
        # Calculate summary stats
        final_balance = tester.balance
        if tester.coin_balance > 0:
            current_price = df.iloc[-1]['close']
            final_balance += tester.coin_balance * current_price
            
        total_return = (final_balance - tester.initial_balance) / tester.initial_balance * 100
        
        wins = [t for t in trades if t['side'] == 'sell' and t.get('pnl', 0) > 0]
        losses = [t for t in trades if t['side'] == 'sell' and t.get('pnl', 0) <= 0]
        total_sells = len(wins) + len(losses)
        win_rate = (len(wins) / total_sells * 100) if total_sells > 0 else 0
        
        # Convert timestamps to string
        for t in trades:
            t['timestamp'] = t['timestamp'].isoformat()
        
        return {
            "trades": trades,
            "summary": {
                "initial_balance": tester.initial_balance,
                "final_balance": final_balance,
                "total_return": total_return,
                "total_trades": len(trades),
                "win_rate": win_rate
            }
        }
    except Exception as e:
        logging.error(f"Backtest failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/config")
def get_config():
    return {
        "trading": {
            "timeframe": config.TIMEFRAME,
            "trade_amount_krw": config.TRADE_AMOUNT_KRW,
            "stop_loss_pct": config.STOP_LOSS_PCT,
            "take_profit_pct": config.TAKE_PROFIT_PCT
        },
        "strategy": {
            "rsi_period": config.RSI_PERIOD,
            "rsi_oversold": config.RSI_OVERSOLD,
            "rsi_overbought": config.RSI_OVERBOUGHT,
            "bb_period": config.BB_PERIOD,
            "bb_std": config.BB_STD,
            "macd_fast": config.MACD_FAST,
            "macd_slow": config.MACD_SLOW,
            "macd_signal": config.MACD_SIGNAL,
            "sma_short": config.SMA_SHORT,
            "sma_long": config.SMA_LONG,
            "stoch_k": config.STOCH_K,
            "stoch_d": config.STOCH_D,
            "stoch_smooth": config.STOCH_SMOOTH
        }
    }

# Background Trader Loop
def run_trader():
    trader = Trader()
    logging.info("Trader loop started")
    
    # Ensure KRW-BTC exists
    db = SessionLocal()
    try:
        btc = db.query(TargetCoins).filter(TargetCoins.symbol == "KRW-BTC").first()
        if not btc:
            db.add(TargetCoins(symbol="KRW-BTC"))
            db.commit()
    except Exception as e:
        logging.warning(f"Could not add default coin: {e}")
        db.rollback()
    finally:
        db.close()

    while True:
        try:
            logging.info("Running trader...")
            trader.run_once()
        except Exception as e:
            logging.error(f"Error in trader loop: {e}")
        
        # Sleep for 1 minute (check often, but run_once fetches 15m candles)
        # Ideally we should align with 15m boundaries, but for now simple sleep is fine
        time.sleep(60)

@app.on_event("startup")
def startup_event():
    t = threading.Thread(target=run_trader, daemon=True)
    t.start()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
