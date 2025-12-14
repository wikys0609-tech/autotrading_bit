from backtester import Backtester
import argparse

def main():
    parser = argparse.ArgumentParser(description='Run Crypto Backtest')
    parser.add_argument('--symbol', type=str, default='KRW-BTC', help='Trading Symbol (e.g. KRW-BTC)')
    parser.add_argument('--timeframe', type=str, default='15m', help='Timeframe (e.g. 15m, 1h)')
    parser.add_argument('--limit', type=int, default=200, help='Number of candles to fetch')
    
    args = parser.parse_args()
    
    print(f"Running backtest for {args.symbol} ({args.timeframe}) with {args.limit} candles...")
    
    tester = Backtester(args.symbol)
    tester.fetch_historical_data(args.timeframe, args.limit)
    tester.run()

if __name__ == "__main__":
    main()
