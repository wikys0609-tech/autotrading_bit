import unittest
from unittest.mock import MagicMock, patch
import sys
import pandas as pd

# Mock pandas_ta to avoid dependency issues
sys.modules['pandas_ta'] = MagicMock()

from trader import Trader
import config

class TestRiskManagement(unittest.TestCase):
    def setUp(self):
        self.trader = Trader()
        self.trader.exchange = MagicMock()
        self.trader.db = MagicMock()
        
        # Mock Target Coin
        mock_coin = MagicMock()
        mock_coin.symbol = "KRW-BTC"
        self.trader.get_target_coins = MagicMock(return_value=[mock_coin])
        
        # Mock Indicators (return neutral votes to isolate Risk Management)
        self.trader.calculate_indicators = MagicMock(return_value=pd.DataFrame({'close': [100]})) # Dummy DF
        self.trader.get_votes = MagicMock(return_value={'buy': 0, 'sell': 0, 'details': {}})
        
        # Mock execute_trade to capture calls
        self.trader.execute_trade = MagicMock()

    def test_stop_loss(self):
        print("\nTesting Stop Loss...")
        # Setup: Bought at 10000, Current Price 9000 (-10%)
        # Config SL is -0.03 (-3%)
        
        # Mock Balance: Holding 1 BTC, Avg Price 10000
        self.trader.exchange.fetch_balance.return_value = {
            'KRW': {'free': 100000},
            'BTC': {'free': 1},
            'info': [{'currency': 'BTC', 'avg_buy_price': '10000'}]
        }
        
        # Mock Market Data: Current Price 9000
        mock_df = pd.DataFrame({'close': [9000, 9000, 9000, 9000, 9000]})
        self.trader.fetch_data = MagicMock(return_value=mock_df)
        self.trader.calculate_indicators = MagicMock(return_value=mock_df)
        
        # Run
        self.trader.run_once()
        
        # Verify
        self.trader.execute_trade.assert_called()
        args = self.trader.execute_trade.call_args[0]
        symbol, decision, price, details, avg_price = args
        
        print(f"Decision: {decision}")
        print(f"Details: {details}")
        
        self.assertEqual(decision, 'sell')
        self.assertIn('Risk', details)
        self.assertTrue('Stop Loss' in details['Risk'])

    def test_take_profit(self):
        print("\nTesting Take Profit...")
        # Setup: Bought at 10000, Current Price 12000 (+20%)
        # Config TP is 0.07 (+7%)
        
        # Mock Balance
        self.trader.exchange.fetch_balance.return_value = {
            'KRW': {'free': 100000},
            'BTC': {'free': 1},
            'info': [{'currency': 'BTC', 'avg_buy_price': '10000'}]
        }
        
        # Mock Market Data: Current Price 12000
        mock_df = pd.DataFrame({'close': [12000, 12000, 12000, 12000, 12000]})
        self.trader.fetch_data = MagicMock(return_value=mock_df)
        self.trader.calculate_indicators = MagicMock(return_value=mock_df)
        
        # Run
        self.trader.run_once()
        
        # Verify
        self.trader.execute_trade.assert_called()
        args = self.trader.execute_trade.call_args[0]
        symbol, decision, price, details, avg_price = args
        
        print(f"Decision: {decision}")
        print(f"Details: {details}")
        
        self.assertEqual(decision, 'sell')
        self.assertIn('Risk', details)
        self.assertTrue('Take Profit' in details['Risk'])

if __name__ == '__main__':
    unittest.main()
