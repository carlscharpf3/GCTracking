import React, { useState, useEffect } from 'react';
import { RosterMember, SquadName, Rank, YearOption, UserProfile } from '../types';
import { SQUADS, RANKS } from '../constants';
import { UserPlus, Trash2, Edit2, ChevronDown, ChevronRight, Save, BarChart2, Mail, AlertCircle, CheckSquare, Square, XCircle, Clipboard, FilePlus, PlusCircle } from 'lucide-react';

interface RosterManagerProps {
  currentUser?: UserProfile;
  roster: RosterMember[];
  selectedYear: YearOption;
  availableYears: number[];
  onYearChange: (year: YearOption) => void;
  onAddYear: (year: number) => void;
  onAddMember: (member: Omit<RosterMember, 'id' | 'stats'>) => void;
  onBulkAddMembers?: (members: Omit<RosterMember, 'id' | 'stats'>[]) => void;
  onRemoveMember: (id: string) => void;
  onUpdateMember: (id: string, data: Partial<RosterMember>) => void;
  onManageStats: (id: string) => void;
  onBulkRemove?: (ids: string[]) => void;
  onBulkUpdate?: (ids: string[], data: Partial<RosterMember>) => void;
}

export const RosterManager: React.FC<RosterManagerProps> = ({ 
  currentUser, roster, selectedYear, availableYears, onYearChange, onAddYear, onAddMember, onBulkAddMembers, onRemoveMember, onUpdateMember, onManageStats,
  onBulkRemove, onBulkUpdate
}) => {
  const [openSquads, setOpenSquads] = useState<Record<string, boolean>>(
    SQUADS.reduce((acc, s) => ({...acc, [s]: true}), {})
  );
  
  // Selection State
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Bulk Edit State
  const [bulkAction, setBulkAction] = useState<'none' | 'rank' | 'squad'>('none');
  const [bulkValue, setBulkValue] = useState<string>('');

  // Bulk Import State
  const [isImporting, setIsImporting] = useState(false);
  const [importText, setImportText] = useState('');

  useEffect(() => {
    // Clear selection when year changes
    setSelectedIds(new Set());
    setBulkAction('none');
    setIsImporting(false);
  }, [selectedYear]);

  const toggleSquad = (squad: string) => {
    setOpenSquads(prev => ({ ...prev, [squad]: !prev[squad] }));
  };

  const toggleSelection = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const toggleSelectAllSquad = (ids: string[], shouldSelect: boolean) => {
    const newSet = new Set(selectedIds);
    ids.forEach(id => {
      if (shouldSelect) newSet.add(id);
      else newSet.delete(id);
    });
    setSelectedIds(newSet);
  };

  const handleBulkAction = () => {
    if (selectedIds.size === 0) return;

    if (bulkAction === 'rank' && bulkValue && onBulkUpdate) {
      onBulkUpdate(Array.from(selectedIds), { rank: bulkValue as Rank });
    } else if (bulkAction === 'squad' && bulkValue && onBulkUpdate) {
      onBulkUpdate(Array.from(selectedIds), { squad: bulkValue as SquadName });
    }
    
    // Reset
    setBulkAction('none');
    setBulkValue('');
    setSelectedIds(new Set());
  };

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0 || !onBulkRemove) return;
    if (window.confirm(`Are you sure you want to delete ${selectedIds.size} selected members?`)) {
      onBulkRemove(Array.from(selectedIds));
      setSelectedIds(new Set());
    }
  };

  const handleProcessImport = () => {
    if (!importText.trim() || !onBulkAddMembers) return;

    const lines = importText.trim().split('\n');
    const newMembers: Omit<RosterMember, 'id' | 'stats'>[] = [];
    let errorCount = 0;

    lines.forEach(line => {
      const parts = line.split(',').map(s => s.trim());
      if (parts.length >= 2) {
        const name = parts[0];
        const dsn = parts[1];
        let rank: Rank = 'Deputy';
        let squad: SquadName = 'Squad 1';
        let email = '';

        if (parts[2]) {
          const r = RANKS.find(r => r.toLowerCase() === parts[2].toLowerCase());
          if (r) rank = r;
        }

        if (parts[3]) {
          const s = SQUADS.find(s => s.toLowerCase() === parts[3].toLowerCase() || s.toLowerCase().replace('squad ', '') === parts[3].toLowerCase());
          if (s) squad = s;
          else if (parts[3].toLowerCase() === 'hmv') squad = 'HMV';
        }

        if (parts[4]) email = parts[4];

        newMembers.push({
          name,
          dsn,
          rank,
          squad,
          linkedEmail: email,
          year: selectedYear as number
        });
      } else {
        if (line.trim()) errorCount++;
      }
    });

    if (newMembers.length > 0) {
      if (window.confirm(`Ready to import ${newMembers.length} members? ${errorCount > 0 ? `(${errorCount} lines skipped)` : ''}`)) {
        onBulkAddMembers(newMembers);
        setImportText('');
        setIsImporting(false);
      }
    } else {
      alert("No valid data found. Please check format.");
    }
  };

  const handleAddNewYear = () => {
    const nextYear = Math.max(...availableYears) + 1;
    if (window.confirm(`Create a new Roster and Database for ${nextYear}?`)) {
      onAddYear(nextYear);
    }
  };

  if (selectedYear === 'All') {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-lg shadow text-center">
        <div className="bg-orange-100 p-4 rounded-full mb-4">
          <AlertCircle size={40} className="text-orange-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Multi-Year View Selected</h2>
        <p className="text-gray-600 max-w-md mb-6">
          You cannot edit the roster while viewing "All Years". Please select a specific year to manage.
        </p>
        <div className="flex gap-2">
            {availableYears.map(year => (
                <button
                    key={year}
                    onClick={() => onYearChange(year as YearOption)}
                    className="px-4 py-2 bg-sheriff-slate text-white rounded hover:bg-sheriff-dark transition"
                >
                    Switch to {year}
                </button>
            ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 relative">
       {/* Year Tabs and Bulk Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-center bg-white p-4 rounded-lg shadow border-b-4 border-sheriff-slate gap-4">
        <div>
           <h2 className="text-2xl font-bold text-gray-800">Roster Management</h2>
           <p className="text-gray-500 text-sm">Managing personnel and stats for: <span className="font-bold text-sheriff-slate">{selectedYear}</span></p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3 items-center">
           <button
             onClick={() => setIsImporting(!isImporting)}
             className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-bold transition-all border ${
               isImporting 
                 ? 'bg-sheriff-slate text-white border-sheriff-slate' 
                 : 'bg-white text-sheriff-slate border-sheriff-slate hover:bg-slate-50'
             }`}
           >
             <FilePlus size={18} />
             {isImporting ? 'Close Import' : 'Bulk Import'}
           </button>

           <div className="flex items-center bg-gray-100 p-1 rounded-lg">
            {availableYears.map(year => (
              <button
                key={year}
                onClick={() => onYearChange(year as YearOption)}
                className={`px-4 py-2 rounded-md text-sm font-semibold transition-all ${selectedYear === year ? 'bg-sheriff-slate text-white shadow' : 'text-gray-600 hover:text-gray-900'}`}
              >
                {year}
              </button>
            ))}
            <button 
              onClick={handleAddNewYear}
              className="ml-1 px-3 py-2 text-sheriff-slate hover:text-green-600 hover:bg-white rounded transition-colors"
              title="Add Next Year"
            >
              <PlusCircle size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Import Panel */}
      {isImporting && (
        <div className="bg-white p-6 rounded-lg shadow-lg border border-gray-200 animate-fadeIn">
          <div className="flex items-center gap-2 mb-4 text-sheriff-slate font-bold border-b pb-2">
            <Clipboard size={20} />
            <h3>Bulk Import Personnel</h3>
          </div>
          <div className="mb-4 text-sm text-gray-600">
            <p className="mb-2">Paste personnel data below. Each line represents one member.</p>
            <div className="bg-gray-100 p-3 rounded font-mono text-xs text-gray-700">
              Format: Name, DSN, Rank, Squad, Email (Optional)<br/>
              Example:<br/>
              John Doe, 1042, Deputy, Squad 1, john.doe@gcso.gov<br/>
              Jane Smith, 1055, Sergeant, Squad 2<br/>
              Bill Officer, 1099, Corporal, HMV
            </div>
          </div>
          <textarea 
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Paste CSV data here..."
            className="w-full h-40 p-3 border border-gray-300 rounded focus:ring-2 focus:ring-sheriff-gold focus:outline-none font-mono text-sm mb-4"
          />
          <div className="flex justify-end gap-3">
            <button 
              onClick={() => { setIsImporting(false); setImportText(''); }}
              className="px-4 py-2 text-gray-600 hover:text-gray-900"
            >
              Cancel
            </button>
            <button 
              onClick={handleProcessImport}
              disabled={!importText.trim()}
              className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 font-bold shadow-sm"
            >
              Process Import
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        {SQUADS.map(squad => (
          <SquadCard 
            key={squad} 
            squad={squad} 
            selectedYear={selectedYear}
            members={roster.filter(m => m.squad === squad)}
            selectedIds={selectedIds}
            isOpen={openSquads[squad]}
            onToggle={() => toggleSquad(squad)}
            onToggleSelection={toggleSelection}
            onToggleSelectAll={toggleSelectAllSquad}
            onAddMember={onAddMember}
            onRemoveMember={onRemoveMember}
            onUpdateMember={onUpdateMember}
            onManageStats={onManageStats}
          />
        ))}
      </div>

      {/* Floating Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-6 z-50 w-11/12 max-w-4xl border border-gray-700">
           <div className="flex items-center gap-2 font-bold text-sheriff-gold">
             <CheckSquare size={20} />
             <span>{selectedIds.size} Selected</span>
           </div>

           <div className="h-8 w-px bg-gray-700 mx-2 hidden md:block"></div>

           {/* Bulk Edit Options */}
           {bulkAction === 'none' ? (
             <div className="flex items-center gap-3 flex-1 overflow-x-auto">
                <button 
                  onClick={() => setBulkAction('rank')}
                  className="px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded text-sm whitespace-nowrap"
                >
                  Set Rank
                </button>
                <button 
                  onClick={() => setBulkAction('squad')}
                  className="px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded text-sm whitespace-nowrap"
                >
                  Move Squad
                </button>
                <div className="flex-1"></div>
                <button 
                  onClick={handleDeleteSelected}
                  className="px-3 py-2 bg-red-800 hover:bg-red-700 rounded text-sm flex items-center gap-2 whitespace-nowrap"
                >
                  <Trash2 size={16} /> Delete Selected
                </button>
                <button 
                  onClick={() => setSelectedIds(new Set())}
                  className="ml-2 text-gray-400 hover:text-white"
                >
                  <XCircle size={24} />
                </button>
             </div>
           ) : (
             <div className="flex items-center gap-3 flex-1">
               <span className="text-sm text-gray-400">
                 {bulkAction === 'rank' ? 'Select New Rank:' : 'Select New Squad:'}
               </span>
               <select
                 value={bulkValue}
                 onChange={(e) => setBulkValue(e.target.value)}
                 className="bg-gray-800 border border-gray-600 text-white rounded px-3 py-1.5 text-sm focus:outline-none focus:border-sheriff-gold"
               >
                 <option value="">-- Select --</option>
                 {bulkAction === 'rank' 
                   ? RANKS.map(r => <option key={r} value={r}>{r}</option>)
                   : SQUADS.map(s => <option key={s} value={s}>{s}</option>)
                 }
               </select>
               <button
                 onClick={handleBulkAction}
                 disabled={!bulkValue}
                 className="px-4 py-1.5 bg-green-700 hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed rounded text-sm font-semibold"
               >
                 Confirm
               </button>
               <button
                 onClick={() => { setBulkAction('none'); setBulkValue(''); }}
                 className="px-4 py-1.5 bg-gray-700 hover:bg-gray-600 rounded text-sm"
               >
                 Cancel
               </button>
             </div>
           )}
        </div>
      )}
    </div>
  );
};

const SquadCard: React.FC<{
  squad: SquadName;
  selectedYear: number;
  members: RosterMember[];
  selectedIds: Set<string>;
  isOpen: boolean;
  onToggle: () => void;
  onToggleSelection: (id: string) => void;
  onToggleSelectAll: (ids: string[], shouldSelect: boolean) => void;
  onAddMember: (member: Omit<RosterMember, 'id' | 'stats'>) => void;
  onRemoveMember: (id: string) => void;
  onUpdateMember: (id: string, data: Partial<RosterMember>) => void;
  onManageStats: (id: string) => void;
}> = ({ squad, selectedYear, members, selectedIds, isOpen, onToggle, onToggleSelection, onToggleSelectAll, onAddMember, onRemoveMember, onUpdateMember, onManageStats }) => {
  
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDsn, setNewDsn] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRank, setNewRank] = useState<Rank>('Deputy');

  // Logic for "Select All" checkbox state
  const allSelected = members.length > 0 && members.every(m => selectedIds.has(m.id));
  const someSelected = members.some(m => selectedIds.has(m.id));

  const handleAdd = () => {
    if (newName.trim()) {
      onAddMember({ 
        name: newName, 
        dsn: newDsn.trim(), 
        rank: newRank, 
        squad,
        year: selectedYear,
        linkedEmail: newEmail.trim()
      });
      setNewName('');
      setNewDsn('');
      setNewEmail('');
      setIsAdding(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAdd();
    }
  };

  const handleSelectAllClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleSelectAll(members.map(m => m.id), !allSelected);
  };

  // Sort members: Sgt -> Cpl -> Deputy
  const sortedMembers = [...members].sort((a, b) => {
    const rankOrder: Record<Rank, number> = { 'Sergeant': 1, 'Corporal': 2, 'Deputy': 3 };
    return rankOrder[a.rank] - rankOrder[b.rank];
  });

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden border border-gray-200">
      <div 
        className="bg-sheriff-slate p-4 flex justify-between items-center cursor-pointer hover:bg-opacity-90 transition-colors"
        onClick={onToggle}
      >
        <div className="flex items-center space-x-3 text-white">
          <button onClick={handleSelectAllClick} className="text-white hover:text-sheriff-gold">
             {allSelected ? <CheckSquare size={20} /> : (someSelected ? <CheckSquare size={20} className="opacity-50" /> : <Square size={20} />)}
          </button>
          
          <div className="flex items-center space-x-2">
            {isOpen ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
            <h3 className="font-bold text-lg">{squad}</h3>
            <span className="bg-sheriff-gold text-sheriff-dark text-xs px-2 py-1 rounded-full font-bold">
                {members.length}
            </span>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="p-4 bg-gray-50">
          <div className="space-y-2">
            {sortedMembers.map(member => (
              <MemberRow 
                key={member.id} 
                member={member} 
                isSelected={selectedIds.has(member.id)}
                onToggleSelect={() => onToggleSelection(member.id)}
                onRemove={() => onRemoveMember(member.id)}
                onUpdate={onUpdateMember}
                onManageStats={onManageStats}
              />
            ))}
          </div>

          {/* Add New Member Row */}
          {isAdding ? (
            <div className="mt-4 flex flex-wrap md:flex-nowrap items-center gap-2 bg-blue-50 p-3 rounded-md border border-blue-200">
              <select 
                value={newRank} 
                onChange={(e) => setNewRank(e.target.value as Rank)}
                className="p-2 border rounded text-sm w-32"
              >
                {RANKS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
              <input 
                type="text" 
                placeholder="DSN" 
                value={newDsn}
                onChange={(e) => setNewDsn(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-24 p-2 border rounded text-sm"
              />
              <input 
                type="text" 
                placeholder="Name" 
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={handleKeyDown}
                className="flex-1 p-2 border rounded text-sm"
                autoFocus
              />
              <input 
                type="text" 
                placeholder="Link Email (Optional)" 
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-40 p-2 border rounded text-sm"
              />
              <button 
                onClick={handleAdd}
                className="bg-green-600 text-white px-3 py-2 rounded text-sm hover:bg-green-700 whitespace-nowrap"
              >
                Save
              </button>
              <button 
                onClick={() => setIsAdding(false)}
                className="bg-gray-400 text-white px-3 py-2 rounded text-sm hover:bg-gray-500 whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button 
              onClick={() => setIsAdding(true)}
              className="mt-4 flex items-center space-x-2 text-sm font-semibold text-sheriff-red hover:underline"
            >
              <UserPlus size={16} />
              <span>Add Personnel to {squad} ({selectedYear})</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

const MemberRow: React.FC<{
  member: RosterMember;
  isSelected: boolean;
  onToggleSelect: () => void;
  onRemove: () => void;
  onUpdate: (id: string, data: Partial<RosterMember>) => void;
  onManageStats: (id: string) => void;
}> = ({ member, isSelected, onToggleSelect, onRemove, onUpdate, onManageStats }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(member.name);
  const [editDsn, setEditDsn] = useState(member.dsn || '');
  const [editRank, setEditRank] = useState(member.rank);
  const [editEmail, setEditEmail] = useState(member.linkedEmail || '');

  const handleSave = () => {
    onUpdate(member.id, { 
      name: editName, 
      dsn: editDsn, 
      rank: editRank,
      linkedEmail: editEmail
    });
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    }
  };

  if (isEditing) {
    return (
      <div className="flex flex-wrap md:flex-nowrap items-center gap-2 bg-white p-3 rounded shadow-sm border border-orange-200">
         <select 
          value={editRank} 
          onChange={(e) => setEditRank(e.target.value as Rank)}
          className="p-1 border rounded text-sm w-32"
        >
          {RANKS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <input 
          value={editDsn}
          onChange={(e) => setEditDsn(e.target.value)}
          onKeyDown={handleKeyDown}
          className="w-20 p-1 border rounded text-sm"
          placeholder="DSN"
        />
        <input 
          value={editName}
          onChange={(e) => setEditName(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 p-1 border rounded text-sm"
          autoFocus
        />
         <input 
          value={editEmail}
          onChange={(e) => setEditEmail(e.target.value)}
          onKeyDown={handleKeyDown}
          className="w-40 p-1 border rounded text-sm"
          placeholder="Link Email"
        />
        <button onClick={handleSave} className="text-green-600 hover:text-green-800"><Save size={18} /></button>
      </div>
    );
  }

  return (
    <div className={`flex items-center justify-between bg-white p-3 rounded shadow-sm border transition-all ${isSelected ? 'border-sheriff-gold bg-yellow-50' : 'border-gray-100 hover:shadow-md'}`}>
      <div className="flex items-center space-x-3">
        {/* Selection Checkbox */}
        <button onClick={onToggleSelect} className="text-gray-400 hover:text-sheriff-gold">
            {isSelected ? <CheckSquare size={20} className="text-sheriff-gold" /> : <Square size={20} />}
        </button>

        <div className={`w-2 h-2 rounded-full ${member.rank === 'Sergeant' ? 'bg-sheriff-gold' : member.rank === 'Corporal' ? 'bg-sheriff-red' : 'bg-gray-400'}`} />
        <div>
          <span className="font-semibold text-gray-800">
            {member.name} 
            {member.dsn && <span className="ml-2 text-gray-400 font-normal text-sm">#{member.dsn}</span>}
          </span>
          {member.linkedEmail && (
            <span className="text-xs text-blue-600 flex items-center gap-1 mt-0.5">
              <Mail size={12} /> {member.linkedEmail}
            </span>
          )}
          <span className="text-xs text-gray-500 uppercase tracking-wide block">{member.rank}</span>
        </div>
      </div>
      <div className="flex space-x-2">
        <button 
          onClick={() => onManageStats(member.id)} 
          className="p-1 text-gray-400 hover:text-sheriff-gold flex items-center gap-1 text-xs font-semibold"
          title="Manage Stats"
        >
          <BarChart2 size={16} />
          <span className="hidden sm:inline">Stats</span>
        </button>
        <button onClick={() => setIsEditing(true)} className="p-1 text-gray-400 hover:text-blue-600" title="Edit Profile">
          <Edit2 size={16} />
        </button>
        <button onClick={onRemove} className="p-1 text-gray-400 hover:text-red-600" title="Remove Member">
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
};