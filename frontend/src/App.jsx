import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import Settings from './components/Settings';
import Backtest from './components/Backtest';
import { LayoutDashboard, Settings as SettingsIcon, Activity, Play } from 'lucide-react';

function NavItem({ to, icon: Icon, label }) {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link to={to} className={`nav-link ${isActive ? 'active' : ''}`}>
      <Icon className={`w-5 h-5 mr-3 ${isActive ? 'text-blue-400' : 'text-slate-500'}`} />
      <span className="font-medium">{label}</span>
    </Link>
  );
}

function App() {
  return (
    <Router>
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="w-64 glass-panel fixed h-full z-20 hidden md:flex flex-col border-r border-white/5">
          <div className="p-6 flex items-center space-x-3 border-b border-white/5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              Antigravity
            </span>
          </div>

          <nav className="flex-1 p-4 space-y-2">
            <NavItem to="/" icon={LayoutDashboard} label="대시보드" />
            <NavItem to="/backtest" icon={Play} label="백테스팅" />
            <NavItem to="/settings" icon={SettingsIcon} label="설정" />
          </nav>

          <div className="p-4 border-t border-white/5">
            <div className="glass-card p-4 rounded-xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 border-blue-500/10">
              <div className="text-xs text-blue-300 font-semibold mb-1">시스템 상태</div>
              <div className="flex items-center space-x-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
                <span className="text-sm text-slate-300">정상 작동 중</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile Nav (Top) */}
        <div className="md:hidden fixed w-full z-20 glass-panel border-b border-white/5 p-4 flex justify-between items-center">
          <span className="text-lg font-bold">Antigravity</span>
          <div className="flex space-x-4">
            <Link to="/"><LayoutDashboard className="w-6 h-6" /></Link>
            <Link to="/backtest"><Play className="w-6 h-6" /></Link>
            <Link to="/settings"><SettingsIcon className="w-6 h-6" /></Link>
          </div>
        </div>

        {/* Main Content */}
        <main className="flex-1 md:ml-64 p-6 md:p-8 pt-20 md:pt-8 overflow-x-hidden">
          <div className="max-w-7xl mx-auto space-y-8">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/backtest" element={<Backtest />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </div>
        </main>
      </div>
    </Router>
  );
}

export default App;
