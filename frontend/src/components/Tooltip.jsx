import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';

function Tooltip({ text }) {
    const [isVisible, setIsVisible] = useState(false);

    return (
        <div className="relative inline-block ml-2 group">
            <HelpCircle
                className="w-4 h-4 text-slate-500 hover:text-blue-400 cursor-help transition-colors"
                onMouseEnter={() => setIsVisible(true)}
                onMouseLeave={() => setIsVisible(false)}
            />
            {isVisible && (
                <div className="absolute z-50 w-64 p-3 text-sm text-slate-200 bg-slate-800 border border-slate-700 rounded-lg shadow-xl -translate-x-1/2 left-1/2 bottom-full mb-2">
                    {text}
                    <div className="absolute w-2 h-2 bg-slate-800 border-r border-b border-slate-700 transform rotate-45 left-1/2 -translate-x-1/2 -bottom-1"></div>
                </div>
            )}
        </div>
    );
}

export default Tooltip;
