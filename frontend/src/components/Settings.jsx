import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Trash2, Plus, Settings as SettingsIcon, Save } from 'lucide-react';
import Tooltip from './Tooltip';

const API_URL = 'http://localhost:8000/api';

function Settings() {
    const [coins, setCoins] = useState([]);
    const [newCoin, setNewCoin] = useState('');
    const [config, setConfig] = useState(null);

    const fetchCoins = async () => {
        try {
            const res = await axios.get(`${API_URL}/coins`);
            setCoins(res.data);
        } catch (error) {
            console.error("Error fetching coins:", error);
        }
    };

    const fetchConfig = async () => {
        try {
            const res = await axios.get(`${API_URL}/config`);
            setConfig(res.data);
        } catch (error) {
            console.error("Error fetching config:", error);
        }
    };

    useEffect(() => {
        fetchCoins();
        fetchConfig();
    }, []);

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!newCoin) return;
        try {
            await axios.post(`${API_URL}/coins`, { symbol: newCoin.toUpperCase() });
            setNewCoin('');
            fetchCoins();
        } catch (error) {
            alert("Error adding coin. Check symbol format (e.g. KRW-BTC).");
        }
    };

    const handleDelete = async (symbol) => {
        if (!window.confirm(`Delete ${symbol}?`)) return;
        try {
            await axios.delete(`${API_URL}/coins/${symbol}`);
            fetchCoins();
        } catch (error) {
            console.error("Error deleting coin:", error);
        }
    };

    const tooltips = {
        timeframe: "분석에 사용할 캔들의 시간 단위입니다 (예: 15m = 15분).",
        trade_amount_krw: "한 번의 매수 거래에 사용할 원화(KRW) 금액입니다.",
        stop_loss_pct: "평균 매수가 대비 가격이 이 비율만큼 하락하면 자동으로 매도합니다 (손절).",
        take_profit_pct: "평균 매수가 대비 가격이 이 비율만큼 상승하면 자동으로 매도합니다 (익절).",
        rsi_period: "RSI(상대강도지수) 계산에 사용되는 캔들 수입니다.",
        rsi_oversold: "RSI가 이 값보다 낮으면 과매도 상태로 판단하여 매수 신호로 간주합니다.",
        rsi_overbought: "RSI가 이 값보다 높으면 과매수 상태로 판단하여 매도 신호로 간주합니다.",
        bb_period: "볼린저 밴드 계산에 사용되는 캔들 수입니다.",
        bb_std: "볼린저 밴드의 폭을 결정하는 표준편차 승수입니다.",
        macd_fast: "MACD의 단기 이동평균 기간입니다.",
        macd_slow: "MACD의 장기 이동평균 기간입니다.",
        macd_signal: "MACD의 시그널 라인 기간입니다.",
        sma_short: "단기 단순 이동평균(SMA) 기간입니다.",
        sma_long: "장기 단순 이동평균(SMA) 기간입니다.",
        stoch_k: "스토캐스틱 오실레이터의 %K 기간입니다.",
        stoch_d: "스토캐스틱 오실레이터의 %D 기간입니다.",
        stoch_smooth: "스토캐스틱 오실레이터의 평활화(Smooth) 기간입니다."
    };

    return (
        <div className="space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-white">설정</h1>
                <p className="text-slate-400 mt-1">관심 코인 및 매매 파라미터 관리</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Target Coins Section */}
                <div className="glass-panel p-6 rounded-2xl">
                    <h2 className="text-xl font-semibold text-white mb-6 flex items-center">
                        <Plus className="w-5 h-5 mr-2 text-blue-400" />
                        관심 코인
                    </h2>

                    {/* Add Form */}
                    <form onSubmit={handleAdd} className="flex gap-4 mb-6">
                        <input
                            type="text"
                            value={newCoin}
                            onChange={(e) => setNewCoin(e.target.value)}
                            placeholder="예: KRW-ETH"
                            className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                        />
                        <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg flex items-center font-medium transition">
                            <Plus className="w-4 h-4 mr-2" /> 추가
                        </button>
                    </form>

                    {/* List */}
                    <div className="space-y-3">
                        {coins.map((coin) => (
                            <div key={coin.symbol} className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/5 hover:bg-white/10 transition">
                                <div className="flex items-center">
                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-slate-700 to-slate-600 flex items-center justify-center text-xs font-bold text-white mr-3">
                                        {coin.symbol.split('-')[1][0]}
                                    </div>
                                    <span className="font-medium text-white">{coin.symbol}</span>
                                </div>
                                <button
                                    onClick={() => handleDelete(coin.symbol)}
                                    className="text-slate-500 hover:text-red-400 p-2 transition-colors"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                        {coins.length === 0 && (
                            <div className="text-center text-slate-500 py-8">
                                등록된 관심 코인이 없습니다.
                            </div>
                        )}
                    </div>
                </div>

                {/* Configuration Section */}
                <div className="glass-panel p-6 rounded-2xl">
                    <h2 className="text-xl font-semibold text-white mb-6 flex items-center">
                        <SettingsIcon className="w-5 h-5 mr-2 text-purple-400" />
                        현재 설정
                    </h2>

                    {config ? (
                        <div className="space-y-6">
                            {/* Trading Settings */}
                            <div>
                                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">매매 파라미터</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {Object.entries(config.trading).map(([key, value]) => (
                                        <div key={key} className="bg-slate-900/50 p-3 rounded-lg border border-white/5">
                                            <div className="flex items-center mb-1">
                                                <span className="text-xs text-slate-400 font-medium uppercase">{key.replace(/_/g, ' ')}</span>
                                                <Tooltip text={tooltips[key] || "No description available."} />
                                            </div>
                                            <div className="text-lg font-mono text-white">{value}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Strategy Settings */}
                            <div>
                                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">전략 파라미터</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {Object.entries(config.strategy).map(([key, value]) => (
                                        <div key={key} className="bg-slate-900/50 p-3 rounded-lg border border-white/5">
                                            <div className="flex items-center mb-1">
                                                <span className="text-xs text-slate-400 font-medium uppercase">{key.replace(/_/g, ' ')}</span>
                                                <Tooltip text={tooltips[key] || "No description available."} />
                                            </div>
                                            <div className="text-lg font-mono text-white">{value}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="flex justify-center py-12">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Settings;
