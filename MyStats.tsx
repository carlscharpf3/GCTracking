import React, { useState, useEffect } from 'react';
import { RosterMember, ArrestStats } from '../types';
import { MONTHS, MONTH_LABELS } from '../constants';
import { Save, Plus, Minus, Lock, ArrowLeft, ChevronLeft, ChevronRight, Clipboard } from 'lucide-react';

interface MyStatsProps {
  member: RosterMember;
  onUpdateStats: (id: string, stats: ArrestStats) => void;
  allowEditing: boolean;
  onBack?: () => void;
  onNext?: () => void;
  onPrev?: () => void;
  hasNext?: boolean;
  hasPrev?: boolean;
}

export const MyStats: React.FC<MyStatsProps> = ({ 
  member, onUpdateStats, allowEditing, 
  onBack, onNext, onPrev, hasNext, hasPrev 
}) => {
  const [localStats, setLocalStats] = useState<ArrestStats>(member.stats);
  const [hasChanges, setHasChanges] = useState(false);
  const [bulkInput, setBulkInput] = useState('');
  const [bulkError, setBulkError] = useState<string | null>(null);

  const currentMonthIndex = new Date().getMonth(); // 0 = Jan
  const currentMonthKey = MONTHS[currentMonthIndex];

  useEffect(() => {
    setLocalStats(member.stats);
    setHasChanges(false);
    setBulkInput('');
    setBulkError(null);
  }, [member]);

  const handleIncrement = (month: string, amount: number) => {
    if (!allowEditing) return;
    setLocalStats(prev => {
      const newVal = Math.max(0, (prev[month] || 0) + amount);
      return { ...prev, [month]: newVal };
    });
    setHasChanges(true);
  };

  const handleInputChange = (month: string, value: string) => {
    if (!allowEditing) return;
    let newVal = parseInt(value);
    
    // Validation: prevent NaN and negative numbers
    if (isNaN(newVal)) newVal = 0;
    if (newVal < 0) newVal = 0;

    setLocalStats(prev => ({...prev, [month]: newVal}));
    setHasChanges(true);
  };

  const handleBulkImport = () => {
    // Regex to split by spaces, tabs, commas, or newlines
    const values = bulkInput.trim().split(/[\s,]+/).map(v => parseInt(v)).filter(v => !isNaN(v));
    
    if (values.length === 0) {
      setBulkError("No valid numbers found in text.");
      return;
    }

    const newStats = { ...localStats };
    let updateCount = 0;
    
    MONTHS.forEach((month, index) => {
      if (index < values.length) {
        newStats[month] = Math.max(0, values[index]);
        updateCount++;
      }
    });

    setLocalStats(newStats);
    setHasChanges(true);
    setBulkInput('');
    setBulkError(null);
  };

  const handleSave = () => {
    onUpdateStats(member.id, localStats);
    setHasChanges(false);
  };

  const totalArrests = Object.values(localStats).reduce((a: number, b: number) => a + b, 0);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Navigation Bar */}
      <div className="flex justify-between items-center">
        <div>
          {onBack && (
            <button 
              onClick={onBack}
              className="flex items-center text-gray-600 hover:text-sheriff-red transition-colors font-medium"
            >
              <ArrowLeft size={20} className="mr-2" />
              Back
            </button>
          )}
        </div>
        
        {/* Next/Prev Controls */}
        {(onPrev || onNext) && (
          <div className="flex items-center space-x-2 bg-white rounded-lg shadow px-2 py-1">
            <button 
              onClick={onPrev}
              disabled={!hasPrev}
              className={`p-2 rounded-full transition-colors ${hasPrev ? 'hover:bg-gray-100 text-gray-700' : 'text-gray-300 cursor-not-allowed'}`}
              title="Previous Personnel"
            >
              <ChevronLeft size={20} />
            </button>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest px-2">Navigate</span>
            <button 
              onClick={onNext}
              disabled={!hasNext}
              className={`p-2 rounded-full transition-colors ${hasNext ? 'hover:bg-gray-100 text-gray-700' : 'text-gray-300 cursor-not-allowed'}`}
              title="Next Personnel"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </div>

      {/* Header Card */}
      <div className="bg-white rounded-lg shadow-lg border-t-4 border-sheriff-gold p-6 flex flex-col md:flex-row justify-between items-center relative">
        <div className="w-full">
           <div className="flex justify-between items-start">
             <div>
                <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                  {allowEditing ? `Editing: ${member.name}` : `Stats: ${member.name}`}
                  {!allowEditing && <Lock size={18} className="text-gray-400" />}
                </h2>
                <div className="flex items-center space-x-2 text-gray-500">
                  <span>{member.rank}</span>
                  <span>•</span>
                  <span>{member.squad}</span>
                  {member.dsn && (
                    <>
                      <span>•</span>
                      <span className="font-mono bg-gray-100 px-1 rounded text-sm">DSN: {member.dsn}</span>
                    </>
                  )}
                </div>
             </div>
             <div className="text-center bg-gray-50 px-6 py-2 rounded-lg border border-gray-200">
                <span className="block text-xs uppercase text-gray-400 font-bold">Total YTD</span>
                <span className="text-3xl font-bold text-sheriff-red">{totalArrests}</span>
             </div>
           </div>
        </div>
      </div>

      {/* Quick Entry for Current Month - Only visible if editing allowed */}
      {allowEditing && (
        <div className="bg-gradient-to-r from-sheriff-red to-sheriff-slate rounded-lg shadow-lg p-6 text-white flex flex-col items-center">
          <h3 className="text-lg font-medium mb-4 uppercase tracking-wider opacity-90">
            Quick Entry - {MONTH_LABELS[currentMonthIndex]}
          </h3>
          <div className="flex items-center space-x-6">
            <button 
              onClick={() => handleIncrement(currentMonthKey, -1)}
              className="p-4 bg-white bg-opacity-10 rounded-full hover:bg-opacity-20 transition"
            >
              <Minus size={32} />
            </button>
            <div className="text-6xl font-bold font-mono">
              {localStats[currentMonthKey]}
            </div>
            <button 
              onClick={() => handleIncrement(currentMonthKey, 1)}
              className="p-4 bg-white bg-opacity-20 rounded-full hover:bg-opacity-30 transition border-2 border-transparent hover:border-white"
            >
              <Plus size={32} />
            </button>
          </div>
        </div>
      )}

      {/* Bulk Data Import */}
      {allowEditing && (
        <div className="bg-white rounded-lg shadow border border-gray-200 p-4">
          <div className="flex items-center gap-2 mb-2 text-sheriff-slate font-bold">
            <Clipboard size={18} />
            <h3>Bulk Import</h3>
          </div>
          <p className="text-xs text-gray-500 mb-3">
            Paste a sequence of numbers (separated by spaces, tabs, or commas) to auto-fill months starting from January. 
            Example: <code className="bg-gray-100 p-0.5 rounded">5 2 0 10 4</code>
          </p>
          <div className="flex gap-2">
            <input 
              type="text"
              value={bulkInput}
              onChange={(e) => setBulkInput(e.target.value)}
              placeholder="Paste numbers here..."
              className="flex-1 border border-gray-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-sheriff-gold focus:outline-none"
            />
            <button 
              onClick={handleBulkImport}
              disabled={!bulkInput.trim()}
              className="bg-sheriff-slate text-white px-4 py-2 rounded text-sm font-semibold hover:bg-opacity-90 disabled:opacity-50"
            >
              Apply Stats
            </button>
          </div>
          {bulkError && <p className="text-red-500 text-xs mt-2">{bulkError}</p>}
        </div>
      )}

      {/* Full Year Grid */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="bg-gray-100 px-6 py-3 border-b border-gray-200">
          <h3 className="font-bold text-gray-700">Annual Breakdown</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-6">
          {MONTHS.map((month, idx) => (
            <div key={month} className="border rounded p-3 flex flex-col items-center hover:bg-gray-50">
              <span className="text-xs text-gray-500 uppercase font-bold mb-2">{MONTH_LABELS[idx]}</span>
              <div className="flex items-center space-x-3">
                {allowEditing && (
                  <button 
                    onClick={() => handleIncrement(month, -1)}
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-200 text-gray-600 hover:bg-gray-300"
                  >
                    <Minus size={14} />
                  </button>
                )}
                <input 
                  type="number"
                  min="0"
                  disabled={!allowEditing}
                  value={localStats[month]}
                  onChange={(e) => handleInputChange(month, e.target.value)}
                  className={`w-16 text-center text-xl font-bold text-gray-800 border-b ${allowEditing ? 'border-gray-300 focus:border-sheriff-red' : 'border-transparent'} focus:outline-none bg-transparent`}
                />
                {allowEditing && (
                  <button 
                     onClick={() => handleIncrement(month, 1)}
                     className="w-8 h-8 flex items-center justify-center rounded-full bg-blue-100 text-blue-600 hover:bg-blue-200"
                  >
                    <Plus size={14} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        {allowEditing && hasChanges && (
          <div className="p-4 bg-gray-50 border-t flex justify-end">
             <button 
              onClick={handleSave}
              className="bg-green-600 text-white px-6 py-2 rounded shadow hover:bg-green-700 font-semibold flex items-center gap-2"
            >
              <Save size={18} />
              Save All Changes
            </button>
          </div>
        )}
      </div>
    </div>
  );
};