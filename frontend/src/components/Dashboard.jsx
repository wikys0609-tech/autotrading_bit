import React, { useEffect, useState } from 'react';
import axios from 'axios';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import {
    TrendingUp, TrendingDown, DollarSign, Activity, Clock, ArrowUpRight, ArrowDownRight
} from 'lucide-react';

const API_URL = 'http://localhost:8000/api';

function StatCard({ title, value, subValue, icon: Icon, trend }) {
    return (
        <div className="glass-card p-6 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <Icon className="w-16 h-16" />
            </div>
            <div className="relative z-10">
                <div className="text-slate-400 text-sm font-medium mb-1">{title}</div>
                <div className="text-3xl font-bold text-white mb-2">{value}</div>
                {subValue && (
                    <div className={`flex items-center text-sm ${trend === 'up' ? 'text-green-400' : trend === 'down' ? 'text-red-400' : 'text-slate-500'}`}>
                        {trend === 'up' ? <ArrowUpRight className="w-4 h-4 mr-1" /> : trend === 'down' ? <ArrowDownRight className="w-4 h-4 mr-1" /> : null}
                        {subValue}
                    </div>
                )}
            </div>
        </div>
    );
}

function Dashboard() {
    const [coins, setCoins] = useState([]);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchData = async () => {
        try {
            setError(null);
            const [coinsRes, historyRes] = await Promise.all([
                axios.get(`${API_URL}/coins`),
                axios.get(`${API_URL}/history`)
            ]);
            setCoins(coinsRes.data);
            setHistory(historyRes.data);
        } catch (error) {
            console.error("Error fetching data:", error);
            setError("Failed to connect to server. Please ensure the backend is running.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 5000); // Poll every 5s
        return () => clearInterval(interval);
    }, []);

    // Process data for charts
    const chartData = history.slice().reverse().map((trade, index) => ({
        name: index,
        price: trade.price,
        pnl: trade.profit_loss || 0,
        time: new Date(trade.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }));

    if (loading && !coins.length && !error) return (
        <div className="flex items-center justify-center h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
        </div>
    );

    if (error && !coins.length) return (
        <div className="flex items-center justify-center h-96 text-red-400 flex-col">
            <div className="text-xl font-bold mb-2">Connection Error</div>
            <div>{error}</div>
            <button onClick={() => { setLoading(true); fetchData(); }} className="mt-4 px-4 py-2 bg-blue-600 rounded hover:bg-blue-500 text-white transition">
                Retry
            </button>
        </div>
    );

    const activeCoins = coins.filter(c => c.is_active).length;
    const totalTrades = history.length;
    const totalPnL = history.reduce((acc, trade) => acc + (trade.profit_loss || 0), 0);

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-bold text-white">Dashboard</h1>
                    <p className="text-slate-400 mt-1">Real-time trading overview</p>
                </div>
                <div className="text-sm text-slate-500 flex items-center bg-slate-800/50 px-3 py-1 rounded-full border border-white/5">
                    <span className="w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse"></span>
                    Live Updates
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard
                    title="총 수익"
                    value={`${totalPnL.toLocaleString()} KRW`}
                    subValue={totalPnL >= 0 ? "+ 이익" : "- 손실"}
                    trend={totalPnL >= 0 ? "up" : "down"}
                    icon={DollarSign}
                />
                <StatCard
                    title="활성 전략"
                    value={activeCoins}
                    subValue={`${coins.length}개 코인`}
                    trend="neutral"
                    icon={Activity}
                />
                <StatCard
                    title="총 거래 수"
                    value={totalTrades}
                    subValue="누적"
                    trend="up"
                    icon={TrendingUp}
                />
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* Chart Section */}
                <div className="lg:col-span-2 glass-panel rounded-2xl p-6">
                    <h3 className="text-lg font-semibold text-white mb-6 flex items-center">
                        <Activity className="w-5 h-5 mr-2 text-blue-400" />
                        최근 거래 활동
                    </h3>
                    <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                                <YAxis stroke="#64748b" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }}
                                    itemStyle={{ color: '#3b82f6' }}
                                />
                                <Area type="monotone" dataKey="price" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorPrice)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Active Coins List */}
                <div className="glass-panel rounded-2xl p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">활성 자산</h3>
                    <div className="space-y-4">
                        {coins.map(coin => (
                            <div key={coin.symbol} className="flex justify-between items-center p-3 rounded-xl bg-white/5 hover:bg-white/10 transition border border-white/5">
                                <div className="flex items-center">
                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-yellow-500 flex items-center justify-center text-xs font-bold text-white mr-3">
                                        {coin.symbol.split('-')[1][0]}
                                    </div>
                                    <div>
                                        <div className="font-medium text-white">{coin.symbol}</div>
                                        <div className="text-xs text-slate-400">Upbit</div>
                                    </div>
                                </div>
                                <div className={`text-xs px-2 py-1 rounded-full ${coin.is_active ? 'bg-green-500/20 text-green-400' : 'bg-slate-700 text-slate-400'}`}>
                                    {coin.is_active ? 'Active' : 'Paused'}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Recent Trades Table */}
            <div className="glass-panel rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-white/5 flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-white">최근 거래 내역</h3>
                    <button className="text-sm text-blue-400 hover:text-blue-300 transition">전체 보기</button>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wider">
                            <tr>
                                <th className="p-4 font-medium">시간</th>
                                <th className="p-4 font-medium">코인</th>
                                <th className="p-4 font-medium">구분</th>
                                <th className="p-4 font-medium">가격</th>
                                <th className="p-4 font-medium">수량</th>
                                <th className="p-4 font-medium">수익</th>
                                <th className="p-4 font-medium">사유</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {history.map((trade) => (
                                <tr key={trade.id} className="hover:bg-white/5 transition group">
                                    <td className="p-4 text-slate-400 text-sm">{new Date(trade.timestamp).toLocaleString()}</td>
                                    <td className="p-4 font-medium text-white">{trade.symbol}</td>
                                    <td className="p-4">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${trade.side === 'buy' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                                            }`}>
                                            {trade.side.toUpperCase()}
                                        </span>
                                    </td>
                                    <td className="p-4 text-slate-300">{trade.price.toLocaleString()}</td>
                                    <td className="p-4 text-slate-400">{trade.amount.toFixed(6)}</td>
                                    <td className={`p-4 font-medium ${(trade.profit_loss || 0) > 0 ? 'text-green-400' : (trade.profit_loss || 0) < 0 ? 'text-red-400' : 'text-slate-500'
                                        }`}>
                                        {trade.profit_loss ? `${trade.profit_loss.toLocaleString()} KRW` : '-'}
                                    </td>
                                    <td className="p-4 text-xs text-slate-500 max-w-xs truncate group-hover:text-slate-300 transition">
                                        {trade.strategy_votes}
                                    </td>
                                </tr>
                            ))}
                            {history.length === 0 && (
                                <tr>
                                    <td colSpan="7" className="p-12 text-center text-slate-500">
                                        <Clock className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                        거래 내역이 없습니다.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
