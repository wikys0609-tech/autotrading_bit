import ccxt
import pandas as pd
import ta
import time
import logging
from datetime import datetime
from sqlalchemy.orm import Session
from database import SessionLocal, TradeHistory, TargetCoins, engine
import config
import json
from strategy import Strategy

# Setup Logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class Trader:
    def __init__(self):
        self.exchange = ccxt.upbit({
            'apiKey': config.UPBIT_ACCESS_KEY,
            'secret': config.UPBIT_SECRET_KEY,
            'enableRateLimit': True,
        })

        self.db = SessionLocal()
        self.strategy = Strategy()

    def get_account_info(self, currency):
        try:
            balance = self.exchange.fetch_balance()
            # Upbit specific: 'avg_buy_price' is often in 'info' or needs calculation if not provided directly by ccxt common structure
            # CCXT upbit structure for balance usually has 'info' with detailed list
            # Let's check ccxt upbit implementation or assume standard 'avgBuyPrice' if available in balance[currency]
            # If not, we might need to look at balance['info']
            
            # For Upbit in CCXT:
            # balance[currency] usually has 'free', 'used', 'total'
            # The raw info is in balance['info'] which is a list of accounts
            
            avg_buy_price = 0.0
            coin_balance = 0.0
            
            if currency in balance:
                coin_balance = balance[currency]['free']
                
            # Parse raw info to get avg_buy_price
            if 'info' in balance:
                for account in balance['info']:
                    if account['currency'] == currency:
                        avg_buy_price = float(account.get('avg_buy_price', 0))
                        break
            
            return {'balance': coin_balance, 'avg_buy_price': avg_buy_price}
        except Exception as e:
            logger.error(f"Error fetching account info for {currency}: {e}")
            return {'balance': 0.0, 'avg_buy_price': 0.0}

    def get_target_coins(self):
        return self.db.query(TargetCoins).filter(TargetCoins.is_active == True).all()

    def fetch_data(self, symbol, timeframe=config.TIMEFRAME, limit=200):
        try:
            ohlcv = self.exchange.fetch_ohlcv(symbol, timeframe, limit=limit)
            df = pd.DataFrame(ohlcv, columns=['timestamp', 'open', 'high', 'low', 'close', 'volume'])
            df['timestamp'] = pd.to_datetime(df['timestamp'], unit='ms')
            return df
        except Exception as e:
            logger.error(f"Error fetching data for {symbol}: {e}")
            return None



        return votes

    def execute_trade(self, symbol, decision, current_price, votes_details, avg_buy_price=0):
        # Check balance
        balance = self.exchange.fetch_balance()
        krw_balance = balance['KRW']['free']
        coin_currency = symbol.split('-')[1] # KRW-BTC -> BTC
        coin_balance = balance.get(coin_currency, {'free': 0})['free']
        
        if decision == 'buy':
            if krw_balance >= config.TRADE_AMOUNT_KRW:
                try:
                    # Market Buy
                    # cost = price * amount
                    amount = config.TRADE_AMOUNT_KRW / current_price
                    order = self.exchange.create_market_buy_order(symbol, config.TRADE_AMOUNT_KRW, params={'price': config.TRADE_AMOUNT_KRW}) 
                    # Upbit market buy uses 'price' (cost) in KRW
                    
                    self.log_trade(symbol, 'buy', current_price, amount, votes_details)
                    logger.info(f"Bought {symbol} at {current_price}")
                except Exception as e:
                    logger.error(f"Buy failed: {e}")
            else:
                logger.warning("Insufficient KRW balance")

        elif decision == 'sell':
            # Check if we have enough coin to sell (at least 5000 KRW worth usually)
            if coin_balance * current_price > 5000:
                try:
                    order = self.exchange.create_market_sell_order(symbol, coin_balance)
                    
                    # Calculate PnL
                    pnl = 0
                    if avg_buy_price > 0:
                        pnl = (current_price - avg_buy_price) * coin_balance
                        
                    self.log_trade(symbol, 'sell', current_price, coin_balance, votes_details, pnl)
                    logger.info(f"Sold {symbol} at {current_price}. PnL: {pnl:,.0f} KRW")
                except Exception as e:
                    logger.error(f"Sell failed: {e}")
            else:
                logger.warning("Insufficient coin balance to sell")

    def log_trade(self, symbol, side, price, amount, votes, pnl=None):
        trade = TradeHistory(
            symbol=symbol,
            side=side,
            price=price,
            amount=amount,
            strategy_votes=json.dumps(votes),
            profit_loss=pnl
        )
        self.db.add(trade)
        self.db.commit()

    def run_once(self):
        targets = self.get_target_coins()
        if not targets:
            logger.info("No target coins found. Waiting...")
            return

        for target in targets:
            symbol = target.symbol
            logger.info(f"Processing {symbol}...")
            
            df = self.fetch_data(symbol)
            if df is None: continue
            
            df = self.strategy.calculate_indicators(df)
            votes = self.strategy.get_votes(df)
            
            current_price = df.iloc[-1]['close']
            
            logger.info(f"{symbol} Votes: Buy={votes['buy']}, Sell={votes['sell']}")
            
            # Risk Management
            currency = symbol.split('-')[1]
            account_info = self.get_account_info(currency)
            avg_buy_price = account_info['avg_buy_price']
            coin_balance = account_info['balance']
            
            decision = 'hold'
            risk_triggered = False
            
            # Check SL/TP if we are holding enough
            if coin_balance * current_price > 5000 and avg_buy_price > 0:
                pnl_pct = (current_price - avg_buy_price) / avg_buy_price
                
                if pnl_pct <= config.STOP_LOSS_PCT:
                    decision = 'sell'
                    votes['details']['Risk'] = f'Stop Loss ({pnl_pct*100:.2f}%)'
                    risk_triggered = True
                    logger.info(f"{symbol} Stop Loss triggered at {pnl_pct*100:.2f}%")
                elif pnl_pct >= config.TAKE_PROFIT_PCT:
                    decision = 'sell'
                    votes['details']['Risk'] = f'Take Profit ({pnl_pct*100:.2f}%)'
                    risk_triggered = True
                    logger.info(f"{symbol} Take Profit triggered at {pnl_pct*100:.2f}%")

            if not risk_triggered:
                if votes['buy'] >= 3:
                    decision = 'buy'
                elif votes['sell'] >= 3:
                    decision = 'sell'
            
            # Simple logic: If Buy signal and not holding -> Buy
            # If Sell signal and holding -> Sell
            # If Holding and (SL or TP hit) -> Sell
            
            self.execute_trade(symbol, decision, current_price, votes['details'], avg_buy_price)

if __name__ == "__main__":
    trader = Trader()
    trader.run_once()
