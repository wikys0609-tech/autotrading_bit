import pandas as pd
import ta
import config

class Strategy:
    def __init__(self):
        pass

    def calculate_indicators(self, df):
        # RSI
        df['RSI'] = ta.momentum.rsi(df['close'], window=config.RSI_PERIOD)
        
        # Bollinger Bands
        indicator_bb = ta.volatility.BollingerBands(close=df['close'], window=config.BB_PERIOD, window_dev=config.BB_STD)
        df[f'BBL_{config.BB_PERIOD}_{float(config.BB_STD)}'] = indicator_bb.bollinger_lband()
        df[f'BBU_{config.BB_PERIOD}_{float(config.BB_STD)}'] = indicator_bb.bollinger_hband()
        
        # MACD
        indicator_macd = ta.trend.MACD(close=df['close'], window_slow=config.MACD_SLOW, window_fast=config.MACD_FAST, window_sign=config.MACD_SIGNAL)
        df[f'MACD_{config.MACD_FAST}_{config.MACD_SLOW}_{config.MACD_SIGNAL}'] = indicator_macd.macd()
        df[f'MACDs_{config.MACD_FAST}_{config.MACD_SLOW}_{config.MACD_SIGNAL}'] = indicator_macd.macd_signal()
        
        # SMA
        df['SMA_SHORT'] = ta.trend.sma_indicator(df['close'], window=config.SMA_SHORT)
        df['SMA_LONG'] = ta.trend.sma_indicator(df['close'], window=config.SMA_LONG)
        
        # Stochastic
        indicator_stoch = ta.momentum.StochasticOscillator(high=df['high'], low=df['low'], close=df['close'], window=config.STOCH_K, smooth_window=config.STOCH_SMOOTH)
        df[f'STOCHk_{config.STOCH_K}_{config.STOCH_D}_{config.STOCH_SMOOTH}'] = indicator_stoch.stoch()
        df[f'STOCHd_{config.STOCH_K}_{config.STOCH_D}_{config.STOCH_SMOOTH}'] = indicator_stoch.stoch_signal()
        
        return df

    def get_votes(self, df):
        last_row = df.iloc[-1]
        votes = {'buy': 0, 'sell': 0, 'details': {}}
        
        # 1. RSI
        if last_row['RSI'] < config.RSI_OVERSOLD:
            votes['buy'] += 1
            votes['details']['RSI'] = 'buy'
        elif last_row['RSI'] > config.RSI_OVERBOUGHT:
            votes['sell'] += 1
            votes['details']['RSI'] = 'sell'
        else:
            votes['details']['RSI'] = 'neutral'
            
        # 2. Bollinger Bands
        # BBL (Lower), BBU (Upper)
        bbl = last_row[f'BBL_{config.BB_PERIOD}_{float(config.BB_STD)}']
        bbu = last_row[f'BBU_{config.BB_PERIOD}_{float(config.BB_STD)}']
        if last_row['close'] <= bbl:
            votes['buy'] += 1
            votes['details']['BB'] = 'buy'
        elif last_row['close'] >= bbu:
            votes['sell'] += 1
            votes['details']['BB'] = 'sell'
        else:
            votes['details']['BB'] = 'neutral'
            
        # 3. MACD
        # MACD line > Signal line (Golden Cross) -> Buy
        macd_line = last_row[f'MACD_{config.MACD_FAST}_{config.MACD_SLOW}_{config.MACD_SIGNAL}']
        macd_signal = last_row[f'MACDs_{config.MACD_FAST}_{config.MACD_SLOW}_{config.MACD_SIGNAL}']
        if macd_line > macd_signal:
             votes['buy'] += 1
             votes['details']['MACD'] = 'buy'
        elif macd_line < macd_signal:
             votes['sell'] += 1
             votes['details']['MACD'] = 'sell'
        else:
             votes['details']['MACD'] = 'neutral'

        # 4. SMA
        if last_row['SMA_SHORT'] > last_row['SMA_LONG']:
            votes['buy'] += 1
            votes['details']['SMA'] = 'buy'
        elif last_row['SMA_SHORT'] < last_row['SMA_LONG']:
            votes['sell'] += 1
            votes['details']['SMA'] = 'sell'
        else:
            votes['details']['SMA'] = 'neutral'
            
        # 5. Stochastic
        k = last_row[f'STOCHk_{config.STOCH_K}_{config.STOCH_D}_{config.STOCH_SMOOTH}']
        d = last_row[f'STOCHd_{config.STOCH_K}_{config.STOCH_D}_{config.STOCH_SMOOTH}']
        if k > d and k < 20: # Oversold crossover
            votes['buy'] += 1
            votes['details']['Stoch'] = 'buy'
        elif k < d and k > 80: # Overbought crossover
            votes['sell'] += 1
            votes['details']['Stoch'] = 'sell'
        else:
            votes['details']['Stoch'] = 'neutral'
            
        return votes
