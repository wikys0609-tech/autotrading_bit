import React, { useState } from 'react';
import axios from 'axios';
import { Play, Activity, TrendingUp, DollarSign, Clock, AlertCircle } from 'lucide-react';

const API_URL = 'http://localhost:8000/api';

function Backtest() {
    const [config, setConfig] = useState({
        symbol: 'KRW-BTC',
        timeframe: '15m',
        limit: 200
    });
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const runBacktest = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setResult(null);

        try {
            const res = await axios.post(`${API_URL}/backtest`, config);
            setResult(res.data);
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.detail || "Backtest failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-white">백테스팅</h1>
                <p className="text-slate-400 mt-1">과거 데이터를 기반으로 전략 시뮬레이션</p>
            </div>

            {/* Configuration Panel */}
            <div className="glass-panel p-6 rounded-2xl">
                <form onSubmit={runBacktest} className="flex flex-col md:flex-row gap-4 items-end">
                    <div className="flex-1 w-full">
                        <label className="block text-sm font-medium text-slate-400 mb-2">코인</label>
                        <input
                            type="text"
                            value={config.symbol}
                            onChange={(e) => setConfig({ ...config, symbol: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                            placeholder="예: KRW-BTC"
                        />
                    </div>
                    <div className="flex-1 w-full">
                        <label className="block text-sm font-medium text-slate-400 mb-2">시간 단위</label>
                        <select
                            value={config.timeframe}
                            onChange={(e) => setConfig({ ...config, timeframe: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                        >
                            <option value="1m">1분</option>
                            <option value="3m">3분</option>
                            <option value="5m">5분</option>
                            <option value="15m">15분</option>
                            <option value="30m">30분</option>
                            <option value="1h">1시간</option>
                            <option value="4h">4시간</option>
                            <option value="1d">1일</option>
                        </select>
                    </div>
                    <div className="flex-1 w-full">
                        <label className="block text-sm font-medium text-slate-400 mb-2">캔들 수</label>
                        <input
                            type="number"
                            value={config.limit}
                            onChange={(e) => setConfig({ ...config, limit: parseInt(e.target.value) })}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                            min="50"
                            max="3000"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full md:w-auto bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-lg font-medium flex items-center justify-center transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                        ) : (
                            <>
                                <Play className="w-4 h-4 mr-2" /> 백테스트 실행
                            </>
                        )}
                    </button>
                </form>
            </div>

            {/* Error Message */}
            {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl flex items-center">
                    <AlertCircle className="w-5 h-5 mr-2" />
                    {error}
                </div>
            )}

            {/* Results */}
            {result && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <div className="glass-card p-6">
                            <div className="text-slate-400 text-sm font-medium mb-1">총 수익률</div>
                            <div className={`text-2xl font-bold ${result.summary.total_return >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                {result.summary.total_return.toFixed(2)}%
                            </div>
                        </div>
                        <div className="glass-card p-6">
                            <div className="text-slate-400 text-sm font-medium mb-1">승률</div>
                            <div className="text-2xl font-bold text-blue-400">
                                {result.summary.win_rate.toFixed(2)}%
                            </div>
                        </div>
                        <div className="glass-card p-6">
                            <div className="text-slate-400 text-sm font-medium mb-1">총 거래 수</div>
                            <div className="text-2xl font-bold text-white">
                                {result.summary.total_trades}
                            </div>
                        </div>
                        <div className="glass-card p-6">
                            <div className="text-slate-400 text-sm font-medium mb-1">최종 잔고</div>
                            <div className="text-2xl font-bold text-white">
                                {Math.round(result.summary.final_balance).toLocaleString()} KRW
                            </div>
                        </div>
                    </div>

                    {/* Trade History */}
                    <div className="glass-panel rounded-2xl overflow-hidden">
                        <div className="p-6 border-b border-white/5">
                            <h3 className="text-lg font-semibold text-white">거래 내역</h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wider">
                                    <tr>
                                        <th className="p-4 font-medium">시간</th>
                                        <th className="p-4 font-medium">구분</th>
                                        <th className="p-4 font-medium">가격</th>
                                        <th className="p-4 font-medium">수량</th>
                                        <th className="p-4 font-medium">수익</th>
                                        <th className="p-4 font-medium">사유</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {result.trades.map((trade, index) => (
                                        <tr key={index} className="hover:bg-white/5 transition">
                                            <td className="p-4 text-slate-400 text-sm">
                                                {new Date(trade.timestamp).toLocaleString()}
                                            </td>
                                            <td className="p-4">
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${trade.side === 'buy' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                                                    {trade.side.toUpperCase()}
                                                </span>
                                            </td>
                                            <td className="p-4 text-slate-300">{trade.price.toLocaleString()}</td>
                                            <td className="p-4 text-slate-400">{trade.amount.toFixed(6)}</td>
                                            <td className={`p-4 font-medium ${(trade.pnl || 0) > 0 ? 'text-green-400' : (trade.pnl || 0) < 0 ? 'text-red-400' : 'text-slate-500'}`}>
                                                {trade.pnl ? `${Math.round(trade.pnl).toLocaleString()} KRW` : '-'}
                                            </td>
                                            <td className="p-4 text-xs text-slate-500 max-w-xs truncate">
                                                {trade.reason}
                                            </td>
                                        </tr>
                                    ))}
                                    {result.trades.length === 0 && (
                                        <tr>
                                            <td colSpan="6" className="p-12 text-center text-slate-500">
                                                이 기간 동안 거래가 없습니다.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Backtest;
