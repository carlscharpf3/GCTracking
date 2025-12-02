import React, { useState, useEffect } from 'react';
import { db } from './services/dataService';
import { UserProfile, RosterMember, ArrestStats, Rank, YearOption } from './types';
import { Dashboard } from './components/Dashboard';
import { RosterManager } from './components/RosterManager';
import { ManageUsers } from './components/ManageUsers';
import { MyStats } from './components/MyStats';
import { Login } from './components/Login';
import { Shield, LayoutDashboard, Users, BarChart2, LogOut, Menu, X, UserCog } from 'lucide-react';
import { SQUADS } from './constants';

type View = 'dashboard' | 'roster' | 'mystats' | 'manage-users';

const App: React.FC = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [roster, setRoster] = useState<RosterMember[]>([]);
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedYear, setSelectedYear] = useState<YearOption>(2025);

  useEffect(() => {
    if (!user) return; // Only fetch data if user exists

    const init = async () => {
      setLoading(true);
      const currentUser = db.getCurrentUser();
      setUser(currentUser);
      
      const years = await db.getAvailableYears();
      setAvailableYears(years);

      const data = await db.getRoster(selectedYear);
      setRoster(data);
      setLoading(false);
    };
    init();
  }, [selectedYear, user]);

  // Handlers
  const handleLogin = async (email: string) => {
    setLoading(true);
    const u = await db.login(email);
    setUser(u);
    setCurrentView('dashboard');
    setSelectedMemberId(null);
    setLoading(false);
  };

  const handleLogout = async () => {
    await db.logout();
    setUser(null);
    setSelectedMemberId(null);
    setCurrentView('dashboard');
  };

  const handleAddYear = async (year: number) => {
    await db.addYear(year);
    const years = await db.getAvailableYears();
    setAvailableYears(years);
    setSelectedYear(year);
  };

  const handleAddMember = async (member: Omit<RosterMember, 'id' | 'stats'>) => {
    await db.addMember(member);
    setRoster(await db.getRoster(selectedYear));
  };

  const handleBulkAddMembers = async (members: Omit<RosterMember, 'id' | 'stats'>[]) => {
    await db.addMembers(members);
    setRoster(await db.getRoster(selectedYear));
  };

  const handleRemoveMember = async (id: string) => {
    await db.removeMember(id);
    setRoster(await db.getRoster(selectedYear));
  };

  const handleBulkRemove = async (ids: string[]) => {
    await db.removeMembers(ids);
    setRoster(await db.getRoster(selectedYear));
  };

  const handleUpdateMember = async (id: string, data: Partial<RosterMember>) => {
    await db.updateMemberProfile(id, data);
    setRoster(await db.getRoster(selectedYear));
  };

  const handleBulkUpdate = async (ids: string[], data: Partial<RosterMember>) => {
    await db.updateMembers(ids, data);
    setRoster(await db.getRoster(selectedYear));
  };

  const handleUpdateStats = async (id: string, stats: ArrestStats) => {
    await db.updateMemberStats(id, stats);
    setRoster(await db.getRoster(selectedYear));
  };

  const handleManageStats = (id: string) => {
    setSelectedMemberId(id);
    setCurrentView('mystats');
  };

  const getSortedRoster = () => {
    return [...roster].sort((a, b) => {
      const squadIdxA = SQUADS.indexOf(a.squad);
      const squadIdxB = SQUADS.indexOf(b.squad);
      if (squadIdxA !== squadIdxB) return squadIdxA - squadIdxB;
      const rankOrder: Record<Rank, number> = { 'Sergeant': 0, 'Corporal': 1, 'Deputy': 2 };
      return (rankOrder[a.rank] || 99) - (rankOrder[b.rank] || 99);
    });
  };

  const sortedRoster = getSortedRoster();

  const handleNextMember = () => {
    if (!selectedMemberId) return;
    const idx = sortedRoster.findIndex(r => r.id === selectedMemberId);
    if (idx !== -1 && idx < sortedRoster.length - 1) {
      setSelectedMemberId(sortedRoster[idx + 1].id);
    }
  };

  const handlePrevMember = () => {
    if (!selectedMemberId) return;
    const idx = sortedRoster.findIndex(r => r.id === selectedMemberId);
    if (idx > 0) {
      setSelectedMemberId(sortedRoster[idx - 1].id);
    }
  };

  const handleBack = () => {
    if (user?.role === 'admin') {
      setCurrentView('roster');
      setSelectedMemberId(null);
    } else {
      setCurrentView('dashboard');
    }
  };

  const getStatsMember = (): RosterMember | undefined => {
    if (selectedMemberId) {
      return roster.find(r => r.id === selectedMemberId);
    }
    if (user?.rosterId) {
      return roster.find(r => r.id === user.rosterId);
    }
    return undefined;
  };

  if (!user) {
    return <Login onLogin={handleLogin} isLoading={loading} />;
  }

  const NavItem = ({ view, icon: Icon, label, onClick }: { view: View; icon: any; label: string; onClick?: () => void }) => (
    <button
      onClick={() => {
        if (onClick) onClick();
        else {
          setCurrentView(view);
          setSelectedMemberId(null);
        }
        setSidebarOpen(false);
      }}
      className={`w-full flex items-center space-x-3 px-6 py-4 transition-colors ${
        currentView === view && !selectedMemberId && view !== 'mystats' 
          ? 'bg-sheriff-gold text-sheriff-dark font-bold border-r-4 border-sheriff-red' 
          : (currentView === view && view === 'mystats' && !selectedMemberId && user.rosterId)
            ? 'bg-sheriff-gold text-sheriff-dark font-bold border-r-4 border-sheriff-red'
            : 'text-gray-300 hover:bg-sheriff-slate hover:text-white'
      }`}
    >
      <Icon size={20} />
      <span>{label}</span>
    </button>
  );

  const statsMember = getStatsMember();
  const currentMemberIndex = statsMember ? sortedRoster.findIndex(r => r.id === statsMember.id) : -1;
  const hasPrev = currentMemberIndex > 0;
  const hasNext = currentMemberIndex !== -1 && currentMemberIndex < sortedRoster.length - 1;

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col md:flex-row">
      <div className="md:hidden bg-sheriff-slate text-white p-4 flex justify-between items-center shadow-md z-20">
        <div className="flex items-center space-x-2">
           <Shield size={24} className="text-sheriff-gold" />
           <span className="font-bold">GCSO Tracker</span>
        </div>
        <button onClick={() => setSidebarOpen(!sidebarOpen)}>
          {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      <aside className={`fixed inset-y-0 left-0 z-10 w-64 bg-sheriff-dark text-white transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 flex flex-col items-center border-b border-gray-700">
           <div className="w-16 h-16 bg-sheriff-slate rounded-full flex items-center justify-center mb-4 border-2 border-sheriff-gold shadow-lg">
             <Shield size={32} className="text-sheriff-gold" />
           </div>
           <h2 className="font-bold text-lg text-sheriff-gold">Greene County</h2>
           <p className="text-xs text-gray-400 uppercase tracking-widest">Sheriff's Office</p>
        </div>

        <nav className="flex-1 mt-6">
          <NavItem view="dashboard" icon={LayoutDashboard} label="Dashboard" />
          
          {user.rosterId && (
            <NavItem 
              view="mystats" 
              icon={BarChart2} 
              label="My Stats" 
              onClick={() => {
                setSelectedMemberId(null);
                setCurrentView('mystats');
              }}
            />
          )}
          
          {user.role === 'admin' && (
            <>
              <NavItem view="roster" icon={Users} label="Roster Mgmt" />
              <NavItem view="manage-users" icon={UserCog} label="Manage Users" />
            </>
          )}
        </nav>

        <div className="p-4 border-t border-gray-700">
          <div className="mb-4 px-2">
            <p className="text-sm font-semibold text-gray-200 truncate" title={user.email}>{user.email}</p>
            <p className="text-xs text-sheriff-gold uppercase">{user.role}</p>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-2 bg-red-900 bg-opacity-50 hover:bg-red-800 text-red-200 py-2 rounded transition"
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-8 overflow-y-auto h-screen pb-24">
        <div className="max-w-7xl mx-auto">
          {currentView === 'dashboard' && (
            <Dashboard 
              roster={roster} 
              selectedYear={selectedYear}
              availableYears={availableYears}
              onYearChange={setSelectedYear}
            />
          )}
          
          {currentView === 'roster' && (
            <RosterManager 
              currentUser={user}
              roster={roster} 
              selectedYear={selectedYear}
              availableYears={availableYears}
              onYearChange={setSelectedYear}
              onAddYear={handleAddYear}
              onAddMember={handleAddMember}
              onBulkAddMembers={handleBulkAddMembers}
              onRemoveMember={handleRemoveMember}
              onBulkRemove={handleBulkRemove}
              onUpdateMember={handleUpdateMember}
              onBulkUpdate={handleBulkUpdate}
              onManageStats={handleManageStats}
            />
          )}

          {currentView === 'manage-users' && user.role === 'admin' && (
            <ManageUsers />
          )}
          
          {currentView === 'mystats' && (
            statsMember ? (
              <MyStats 
                member={statsMember}
                onUpdateStats={handleUpdateStats}
                allowEditing={user.role === 'admin' || (user.rosterId === statsMember.id)}
                onBack={selectedMemberId ? handleBack : undefined}
                onNext={selectedMemberId ? handleNextMember : undefined}
                onPrev={selectedMemberId ? handlePrevMember : undefined}
                hasNext={selectedMemberId ? hasNext : false}
                hasPrev={selectedMemberId ? hasPrev : false}
              />
            ) : (
              <div className="bg-white p-8 rounded-lg shadow text-center">
                <p className="text-gray-500">No personnel record selected.</p>
                {user.role === 'admin' && (
                  <button onClick={() => setCurrentView('roster')} className="mt-4 text-sheriff-red font-bold hover:underline">
                    Go to Roster Management
                  </button>
                )}
              </div>
            )
          )}
        </div>
      </main>

      {sidebarOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-0 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}
    </div>
  );
};

export default App;