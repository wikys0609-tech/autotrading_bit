import ccxt
import pandas as pd
import config
from strategy import Strategy
import logging

# Setup Logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class Backtester:
    def __init__(self, symbol, initial_balance=1000000):
        self.symbol = symbol
        self.initial_balance = initial_balance
        self.balance = initial_balance
        self.coin_balance = 0
        self.exchange = ccxt.upbit() # Public API only for fetching data
        self.strategy = Strategy()
        self.trades = []
        self.avg_buy_price = 0

    def fetch_historical_data(self, timeframe='15m', limit=200):
        logger.info(f"Fetching {limit} candles for {self.symbol}...")
        try:
            ohlcv = self.exchange.fetch_ohlcv(self.symbol, timeframe, limit=limit)
            df = pd.DataFrame(ohlcv, columns=['timestamp', 'open', 'high', 'low', 'close', 'volume'])
            df['timestamp'] = pd.to_datetime(df['timestamp'], unit='ms')
            return df
        except Exception as e:
            logger.error(f"Error fetching data: {e}")
            return None

    def run(self):
        df = self.fetch_historical_data()
        if df is None: return

        # Calculate indicators for the whole dataset
        df = self.strategy.calculate_indicators(df)
        
        logger.info("Starting Backtest...")
        
        for i in range(len(df)):
            # Need at least enough data for indicators (e.g. MACD slow=26)
            if i < 30: continue
            
            # Slice data up to current point to simulate real-time (not strictly necessary if indicators don't look ahead, but safer)
            # Actually, since we calculated indicators on the whole DF, we just look at row i
            # This assumes indicators don't repaint/look ahead. Standard TA libs usually don't.
            
            # We use 'current' row for signals, and execute at 'close' price (simplified)
            # In real trading, we often wait for candle close.
            
            # Create a mini-df for get_votes (it expects a DF to get the last row)
            # Optimization: get_votes only needs the last row, but our current implementation takes a DF.
            # Let's pass the sliced DF ending at i.
            current_slice = df.iloc[:i+1]
            votes = self.strategy.get_votes(current_slice)
            
            current_price = df.iloc[i]['close']
            timestamp = df.iloc[i]['timestamp']
            
            decision = 'hold'
            reason = ''
            
            # Risk Management Check
            if self.coin_balance * current_price > 5000 and self.avg_buy_price > 0:
                pnl_pct = (current_price - self.avg_buy_price) / self.avg_buy_price
                if pnl_pct <= config.STOP_LOSS_PCT:
                    decision = 'sell'
                    reason = f'Stop Loss ({pnl_pct*100:.2f}%)'
                elif pnl_pct >= config.TAKE_PROFIT_PCT:
                    decision = 'sell'
                    reason = f'Take Profit ({pnl_pct*100:.2f}%)'

            # Voting Logic (only if not already selling due to risk)
            if decision == 'hold':
                if votes['buy'] >= 3:
                    decision = 'buy'
                    reason = f"Votes: {votes['buy']}"
                elif votes['sell'] >= 3:
                    decision = 'sell'
                    reason = f"Votes: {votes['sell']}"
            
            # Execute Trade
            if decision == 'buy':
                if self.balance >= config.TRADE_AMOUNT_KRW:
                    amount = config.TRADE_AMOUNT_KRW / current_price
                    cost = config.TRADE_AMOUNT_KRW
                    
                    # Update Balance
                    self.balance -= cost
                    
                    # Update Avg Buy Price
                    total_cost = (self.coin_balance * self.avg_buy_price) + cost
                    self.coin_balance += amount
                    self.avg_buy_price = total_cost / self.coin_balance
                    
                    self.trades.append({
                        'timestamp': timestamp,
                        'side': 'buy',
                        'price': current_price,
                        'amount': amount,
                        'reason': reason,
                        'balance': self.balance,
                        'coin_balance': self.coin_balance
                    })
            
            elif decision == 'sell':
                if self.coin_balance * current_price > 5000:
                    amount = self.coin_balance
                    revenue = amount * current_price
                    pnl = revenue - (amount * self.avg_buy_price)
                    
                    self.balance += revenue
                    self.coin_balance = 0
                    self.avg_buy_price = 0
                    
                    self.trades.append({
                        'timestamp': timestamp,
                        'side': 'sell',
                        'price': current_price,
                        'amount': amount,
                        'reason': reason,
                        'pnl': pnl,
                        'balance': self.balance,
                        'coin_balance': 0
                    })

        # Final Report
        final_value = self.balance + (self.coin_balance * df.iloc[-1]['close'])
        total_return = (final_value - self.initial_balance) / self.initial_balance * 100
        
        print("\n" + "="*30)
        print(f"Backtest Result for {self.symbol}")
        print("="*30)
        print(f"Initial Balance: {self.initial_balance:,.0f} KRW")
        print(f"Final Balance:   {final_value:,.0f} KRW")
        print(f"Total Return:    {total_return:.2f}%")
        print(f"Total Trades:    {len(self.trades)}")
        
        if self.trades:
            print("\nTrade History:")
            for t in self.trades:
                pnl_str = f", PnL: {t['pnl']:,.0f} KRW" if 'pnl' in t else ""
                print(f"{t['timestamp']} {t['side'].upper()} @ {t['price']:,.0f} KRW ({t['amount']:.6f}){pnl_str} | {t['reason']}")
        
        wins = [t for t in self.trades if t['side'] == 'sell' and t['pnl'] > 0]
        losses = [t for t in self.trades if t['side'] == 'sell' and t['pnl'] <= 0]
        win_rate = len(wins) / len([t for t in self.trades if t['side'] == 'sell']) * 100 if [t for t in self.trades if t['side'] == 'sell'] else 0
        
        print(f"Win Rate:        {win_rate:.2f}% ({len(wins)}W / {len(losses)}L)")
        print("="*30 + "\n")
        
        return self.trades
