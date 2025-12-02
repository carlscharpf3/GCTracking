import React, { useMemo, useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend 
} from 'recharts';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { RosterMember, DashboardStats, Rank, YearOption, SquadName } from '../types';
import { MONTHS, MONTH_LABELS, SQUADS } from '../constants';
import { Trophy, Users, TrendingUp, BadgeCheck, Search, Filter, Calendar, Star, CheckSquare, Square, FileDown } from 'lucide-react';

interface DashboardProps {
  roster: RosterMember[];
  selectedYear: YearOption;
  availableYears: number[];
  onYearChange: (year: YearOption) => void;
}

const SQUAD_COLORS: Record<SquadName, string> = {
  'Squad 1': '#EF4444', // Red
  'Squad 2': '#3B82F6', // Blue
  'Squad 3': '#10B981', // Emerald
  'Squad 4': '#F97316', // Orange
  'Squad 5': '#8B5CF6', // Violet
  'Squad 6': '#06B6D4', // Cyan
  'Squad 7': '#EC4899', // Pink
  'HMV': '#C5B358',     // Sheriff Gold
};

export const Dashboard: React.FC<DashboardProps> = ({ roster, selectedYear, availableYears, onYearChange }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [visibleSquads, setVisibleSquads] = useState<Record<string, boolean>>(
    SQUADS.reduce((acc, s) => ({...acc, [s]: true}), {})
  );

  const toggleSquadVisibility = (squad: string) => {
    setVisibleSquads(prev => ({ ...prev, [squad]: !prev[squad] }));
  };

  const toggleAllSquads = (show: boolean) => {
    setVisibleSquads(SQUADS.reduce((acc, s) => ({...acc, [s]: show}), {}));
  };

  // ------------------------------------------------------------------
  // Logic for "All" Years View (Aggregated Data)
  // ------------------------------------------------------------------
  const aggregatedData = useMemo(() => {
    if (selectedYear !== 'All') return null;

    // Group by DSN (Primary Key for Person)
    const personMap = new Map<string, {
      name: string,
      dsn: string,
      squad: string,
      rank: string,
      years: Record<number, number>,
      total: number
    }>();

    // Stats for Charts (Total per Year)
    const yearTotals: Record<number, number> = {};
    availableYears.forEach(y => yearTotals[y] = 0);

    roster.forEach(member => {
      const yearTotal = (Object.values(member.stats) as number[]).reduce((a, b) => a + b, 0);
      yearTotals[member.year] += yearTotal;

      const key = member.dsn || member.name;
      if (!personMap.has(key)) {
        personMap.set(key, {
          name: member.name,
          dsn: member.dsn,
          squad: member.squad,
          rank: member.rank,
          years: {},
          total: 0
        });
      }
      
      const record = personMap.get(key)!;
      // Use latest available metadata
      if (member.year === Math.max(...availableYears)) {
        record.squad = member.squad;
        record.rank = member.rank;
      }
      
      record.years[member.year] = yearTotal;
      record.total += yearTotal;
    });

    const tableData = Array.from(personMap.values());
    const chartData = availableYears.map(y => ({ name: y.toString(), arrests: yearTotals[y] || 0 }));
    const totalArrestsAllTime = Object.values(yearTotals).reduce((a,b) => a+b, 0);

    return { tableData, chartData, totalArrestsAllTime };
  }, [roster, selectedYear, availableYears]);


  // ------------------------------------------------------------------
  // Logic for Single Year View
  // ------------------------------------------------------------------
  const singleYearStats: DashboardStats | null = useMemo(() => {
    if (selectedYear === 'All') return null;

    let totalArrestsYTD = 0;
    const squadMap: Record<string, number> = {};
    
    // Initialize monthly trend data structure
    const monthlyTrendData = MONTHS.map((m, idx) => {
      const entry: any = { name: MONTH_LABELS[idx] };
      SQUADS.forEach(s => entry[s] = 0);
      return entry;
    });
    
    let topDeputyName = "N/A";
    let topDeputyCount = -1;
    let topCorporalName = "N/A";
    let topCorporalCount = -1;
    let topSergeantName = "N/A";
    let topSergeantCount = -1;

    SQUADS.forEach(s => squadMap[s] = 0);

    roster.forEach(member => {
      let memberTotal = 0;
      MONTHS.forEach((month, idx) => {
        const val = member.stats[month] || 0;
        memberTotal += val;
        
        // Add to monthly trend for this squad
        if (monthlyTrendData[idx]) {
           monthlyTrendData[idx][member.squad] += val;
        }
      });

      totalArrestsYTD += memberTotal;
      if (squadMap[member.squad] !== undefined) {
        squadMap[member.squad] += memberTotal;
      }

      // Check ranks for top performers
      if (member.rank === 'Deputy' && memberTotal > topDeputyCount) {
        topDeputyCount = memberTotal;
        topDeputyName = member.name;
      }
      if (member.rank === 'Corporal' && memberTotal > topCorporalCount) {
        topCorporalCount = memberTotal;
        topCorporalName = member.name;
      }
      if (member.rank === 'Sergeant' && memberTotal > topSergeantCount) {
        topSergeantCount = memberTotal;
        topSergeantName = member.name;
      }
    });

    const topSquadEntry = Object.entries(squadMap).sort((a, b) => b[1] - a[1])[0];
    const topSquad = topSquadEntry ? topSquadEntry[0] : "N/A";

    const squadComparison = SQUADS.map(s => ({
      name: s,
      arrests: squadMap[s] || 0
    }));

    return {
      totalArrestsYTD,
      topSquad,
      topDeputy: topDeputyName,
      topCorporal: topCorporalName,
      topSergeant: topSergeantName,
      monthlyTrend: monthlyTrendData,
      squadComparison
    };
  }, [roster, selectedYear]);

  // ------------------------------------------------------------------
  // Filtered Roster / Table Logic
  // ------------------------------------------------------------------
  const tableContent = useMemo(() => {
    if (selectedYear === 'All' && aggregatedData) {
      let data = aggregatedData.tableData;
      if (searchTerm) {
        const lower = searchTerm.toLowerCase();
        data = data.filter(r => 
          r.name.toLowerCase().includes(lower) || 
          (r.dsn && r.dsn.toLowerCase().includes(lower))
        );
      }
      // Sort by Total Arrests Descending
      return data.sort((a,b) => b.total - a.total);
    } else {
      let data = roster;
      if (searchTerm) {
        const lower = searchTerm.toLowerCase();
        data = roster.filter(m =>
          m.name.toLowerCase().includes(lower) ||
          (m.dsn && m.dsn.toLowerCase().includes(lower)) ||
          m.squad.toLowerCase().includes(lower)
        );
      }
      
      // Default Sort: Total Arrests Descending
      return [...data].sort((a, b) => {
        const totalA = (Object.values(a.stats) as number[]).reduce((acc, val) => acc + val, 0);
        const totalB = (Object.values(b.stats) as number[]).reduce((acc, val) => acc + val, 0);
        return totalB - totalA;
      });
    }
  }, [roster, aggregatedData, selectedYear, searchTerm]);

  // ------------------------------------------------------------------
  // PDF Export Logic
  // ------------------------------------------------------------------
  const handleExportPDF = () => {
    const doc = new jsPDF();
    const title = `GCSO Arrest Report - ${selectedYear === 'All' ? 'Combined History' : selectedYear}`;
    const timestamp = new Date().toLocaleDateString();

    // 1. Header
    doc.setFillColor(47, 79, 79); // Sheriff Slate
    doc.rect(0, 0, 210, 25, 'F');
    doc.setFontSize(18);
    doc.setTextColor(255, 255, 255);
    doc.text("Greene County Sheriff's Office", 14, 16);
    
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(title, 14, 35);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated on: ${timestamp}`, 14, 41);

    let summaryY = 50;

    // 2. Summary Stats
    doc.setFontSize(11);
    doc.setTextColor(0);
    doc.setFont("helvetica", "bold");
    
    if (selectedYear !== 'All' && singleYearStats) {
       const stats = [
         `Total Arrests: ${singleYearStats.totalArrestsYTD}`,
         `Top Squad: ${singleYearStats.topSquad}`,
         `Top Deputy: ${singleYearStats.topDeputy}`,
         `Top Sergeant: ${singleYearStats.topSergeant}`,
         `Top Corporal: ${singleYearStats.topCorporal}`
       ];
       
       stats.forEach((stat, i) => {
         const x = 14 + (i % 2) * 90;
         const y = summaryY + Math.floor(i / 2) * 8;
         doc.text(stat, x, y);
       });
       summaryY += 24;

    } else if (aggregatedData) {
       doc.text(`Grand Total Arrests (All Years): ${aggregatedData.totalArrestsAllTime}`, 14, summaryY);
       summaryY += 15;
    }

    // 3. Table Data Preparation
    let tableHeaders: string[] = [];
    let tableRows: string[][] = [];

    if (selectedYear === 'All' && aggregatedData) {
      tableHeaders = ['Name', 'DSN', 'Squad', 'Rank', ...availableYears.map(String), 'Total'];
      tableRows = (tableContent as any[]).map(row => [
        row.name,
        row.dsn || '-',
        row.squad,
        row.rank,
        ...availableYears.map(y => (row.years[y] || 0).toString()),
        row.total.toString()
      ]);
    } else {
      // Single Year
      tableHeaders = ['Name', 'DSN', 'Squad', 'Rank', 'Total', ...MONTH_LABELS];
      tableRows = (tableContent as RosterMember[]).map(member => {
        const total = (Object.values(member.stats) as number[]).reduce((a, b) => a + b, 0);
        return [
          member.name,
          member.dsn || '-',
          member.squad,
          member.rank,
          total.toString(),
          ...MONTHS.map(m => member.stats[m].toString())
        ];
      });
    }

    autoTable(doc, {
        startY: summaryY,
        head: [tableHeaders],
        body: tableRows,
        headStyles: { 
          fillColor: [139, 0, 0], // Sheriff Red
          textColor: 255,
          fontStyle: 'bold' 
        },
        styles: { 
          fontSize: 8,
          cellPadding: 2,
        },
        columnStyles: {
          0: { fontStyle: 'bold' }, // Name column bold
          4: { fontStyle: 'bold', textColor: [139, 0, 0] } // Total column highlight
        },
        theme: 'grid'
    });

    doc.save(`GCSO_Arrest_Report_${selectedYear}_${Date.now()}.pdf`);
  };


  return (
    <div className="space-y-6">
      
      {/* Year Selection Header */}
      <div className="bg-white p-4 rounded-lg shadow border-b-4 border-sheriff-gold flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <Calendar size={28} className="text-sheriff-slate" />
          <h2 className="text-xl font-bold text-gray-800">
             Dashboard <span className="text-sheriff-red">{selectedYear === 'All' ? '(Combined History)' : `(${selectedYear})`}</span>
          </h2>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={handleExportPDF}
            className="flex items-center gap-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-3 py-2 rounded-lg text-sm font-semibold transition shadow-sm"
            title="Download PDF Report"
          >
            <FileDown size={18} className="text-sheriff-red" />
            <span className="hidden sm:inline">Export PDF</span>
          </button>

          <div className="flex bg-gray-100 p-1 rounded-lg">
            {availableYears.map(year => (
              <button
                key={year}
                onClick={() => onYearChange(year as YearOption)}
                className={`px-4 py-2 rounded-md text-sm font-semibold transition-all ${selectedYear === year ? 'bg-sheriff-slate text-white shadow' : 'text-gray-600 hover:text-gray-900'}`}
              >
                {year}
              </button>
            ))}
            <div className="w-px bg-gray-300 mx-1"></div>
            <button
                onClick={() => onYearChange('All')}
                className={`px-4 py-2 rounded-md text-sm font-bold transition-all ${selectedYear === 'All' ? 'bg-sheriff-red text-white shadow' : 'text-gray-600 hover:text-sheriff-red'}`}
              >
                ALL
              </button>
          </div>
        </div>
      </div>

      {/* VIEW: ALL YEARS */}
      {selectedYear === 'All' && aggregatedData && (
         <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div className="bg-white p-6 rounded-lg shadow border-l-4 border-sheriff-gold flex items-center">
                <div className="p-3 bg-yellow-100 rounded-full mr-4 text-sheriff-gold">
                  <Trophy size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-500 font-semibold uppercase">Grand Total Arrests</p>
                  <h3 className="text-3xl font-bold text-gray-800">{aggregatedData.totalArrestsAllTime}</h3>
                </div>
              </div>
              <div className="bg-white p-6 rounded-lg shadow">
                 <h3 className="text-sm font-bold text-gray-500 uppercase mb-2">Yearly Progression</h3>
                 <div className="h-24 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={aggregatedData.chartData}>
                        <XAxis dataKey="name" hide />
                        <Tooltip />
                        <Bar dataKey="arrests" fill="#2f4f4f" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                 </div>
              </div>
          </div>

          <div className="bg-white rounded-lg shadow overflow-hidden">
             <div className="p-6 border-b border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Filter size={20} className="text-sheriff-red" />
                  <h3 className="text-lg font-bold text-gray-800">Multi-Year Records</h3>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="text"
                    placeholder="Search records..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sheriff-gold"
                  />
                </div>
             </div>
             <div className="overflow-x-auto">
               <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name / DSN</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Details</th>
                       {availableYears.map(y => (
                          <th key={y} className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">{y}</th>
                       ))}
                      <th className="px-6 py-3 text-center text-xs font-bold text-sheriff-red uppercase tracking-wider bg-red-50">Total</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {(tableContent as any[]).map((row, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                           <div className="text-sm font-bold text-gray-800">{row.name}</div>
                           <div className="text-xs text-gray-500 font-mono">{row.dsn || '-'}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {row.squad} <span className="text-xs text-gray-400">({row.rank})</span>
                        </td>
                        {availableYears.map(y => (
                          <td key={y} className="px-6 py-4 text-center text-sm font-mono text-gray-600">
                            {row.years[y] || '-'}
                          </td>
                        ))}
                        <td className="px-6 py-4 text-center text-sm font-bold text-sheriff-red bg-red-50">
                          {row.total}
                        </td>
                      </tr>
                    ))}
                  </tbody>
               </table>
             </div>
          </div>
         </>
      )}

      {/* VIEW: SINGLE YEAR */}
      {selectedYear !== 'All' && singleYearStats && (
        <>
          {/* Summary Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {/* Cards ... (same as before) */}
            <div className="bg-white p-4 rounded-lg shadow border-l-4 border-sheriff-gold flex flex-col justify-between h-full">
               <div className="flex items-center justify-between mb-2">
                 <p className="text-xs text-gray-500 font-bold uppercase">Total Arrests</p>
                 <Trophy size={18} className="text-sheriff-gold" />
               </div>
               <h3 className="text-2xl font-bold text-gray-800">{singleYearStats.totalArrestsYTD}</h3>
            </div>

            <div className="bg-white p-4 rounded-lg shadow border-l-4 border-purple-500 flex flex-col justify-between h-full">
               <div className="flex items-center justify-between mb-2">
                 <p className="text-xs text-gray-500 font-bold uppercase">Avg / Month</p>
                 <TrendingUp size={18} className="text-purple-500" />
               </div>
               <h3 className="text-2xl font-bold text-gray-800">{Math.round(singleYearStats.totalArrestsYTD / 12)}</h3>
            </div>

            <div className="bg-white p-4 rounded-lg shadow border-l-4 border-sheriff-red flex flex-col justify-between h-full">
               <div className="flex items-center justify-between mb-2">
                 <p className="text-xs text-gray-500 font-bold uppercase">Top Squad</p>
                 <Users size={18} className="text-sheriff-red" />
               </div>
               <h3 className="text-lg font-bold text-gray-800 truncate" title={singleYearStats.topSquad}>{singleYearStats.topSquad}</h3>
            </div>

             <div className="bg-white p-4 rounded-lg shadow border-l-4 border-blue-600 flex flex-col justify-between h-full">
               <div className="flex items-center justify-between mb-2">
                 <p className="text-xs text-gray-500 font-bold uppercase">Top Sergeant</p>
                 <Star size={18} className="text-blue-600" />
               </div>
               <h3 className="text-lg font-bold text-gray-800 truncate" title={singleYearStats.topSergeant}>{singleYearStats.topSergeant}</h3>
            </div>

             <div className="bg-white p-4 rounded-lg shadow border-l-4 border-indigo-500 flex flex-col justify-between h-full">
               <div className="flex items-center justify-between mb-2">
                 <p className="text-xs text-gray-500 font-bold uppercase">Top Corporal</p>
                 <BadgeCheck size={18} className="text-indigo-500" />
               </div>
               <h3 className="text-lg font-bold text-gray-800 truncate" title={singleYearStats.topCorporal}>{singleYearStats.topCorporal}</h3>
            </div>

            <div className="bg-white p-4 rounded-lg shadow border-l-4 border-green-500 flex flex-col justify-between h-full">
               <div className="flex items-center justify-between mb-2">
                 <p className="text-xs text-gray-500 font-bold uppercase">Top Deputy</p>
                 <BadgeCheck size={18} className="text-green-500" />
               </div>
               <h3 className="text-lg font-bold text-gray-800 truncate" title={singleYearStats.topDeputy}>{singleYearStats.topDeputy}</h3>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Arrests by Squad ({selectedYear})</h3>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={singleYearStats.squadComparison}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{fontSize: 12}} />
                    <YAxis />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#fff', borderRadius: '8px' }} 
                      cursor={{fill: 'transparent'}}
                    />
                    <Bar dataKey="arrests" fill="#8B0000" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4">
                <h3 className="text-lg font-bold text-gray-800">Monthly Trends by Squad</h3>
                <div className="text-xs space-x-2 mt-2 sm:mt-0">
                  <button onClick={() => toggleAllSquads(true)} className="text-blue-600 hover:underline">Select All</button>
                  <span className="text-gray-300">|</span>
                  <button onClick={() => toggleAllSquads(false)} className="text-blue-600 hover:underline">Deselect All</button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                {SQUADS.map(squad => (
                  <button
                    key={squad}
                    onClick={() => toggleSquadVisibility(squad)}
                    className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-semibold border transition-colors ${
                      visibleSquads[squad] 
                        ? 'bg-opacity-10 border-transparent text-gray-800' 
                        : 'bg-gray-100 border-gray-300 text-gray-400'
                    }`}
                    style={{ backgroundColor: visibleSquads[squad] ? `${SQUAD_COLORS[squad]}20` : undefined }}
                  >
                    <span 
                      className={`w-2 h-2 rounded-full`} 
                      style={{ backgroundColor: visibleSquads[squad] ? SQUAD_COLORS[squad] : '#9ca3af' }} 
                    />
                    <span>{squad}</span>
                  </button>
                ))}
              </div>

              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={singleYearStats.monthlyTrend}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#fff', borderRadius: '8px' }}
                    />
                    {SQUADS.map(squad => (
                      visibleSquads[squad] && (
                        <Line 
                          key={squad}
                          type="monotone" 
                          dataKey={squad} 
                          stroke={SQUAD_COLORS[squad]} 
                          strokeWidth={2} 
                          dot={{ r: 3, fill: SQUAD_COLORS[squad] }} 
                          activeDot={{ r: 5 }}
                        />
                      )
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Detailed Table Section */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="p-6 border-b border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Filter size={20} className="text-sheriff-red" />
                <h3 className="text-lg font-bold text-gray-800">Personnel Statistics ({selectedYear})</h3>
              </div>
              
              <div className="relative w-full md:w-auto">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Search Name, DSN, Squad..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sheriff-gold focus:border-transparent w-full md:w-64"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider sticky left-0 bg-gray-50 z-10 border-r border-gray-200">
                      Name
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      DSN
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Squad
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Rank
                    </th>
                    <th scope="col" className="px-6 py-3 text-center text-xs font-bold text-sheriff-red uppercase tracking-wider bg-red-50">
                      Total
                    </th>
                    {MONTHS.map((m, i) => (
                      <th key={m} scope="col" className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider border-l border-gray-100">
                        {MONTH_LABELS[i]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {(tableContent as RosterMember[]).map((member, index) => {
                    const total = (Object.values(member.stats) as number[]).reduce((a, b) => a + b, 0);
                    
                    return (
                      <tr 
                        key={member.id} 
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-800 sticky left-0 bg-white z-10 border-r border-gray-100 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                          {member.name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-mono">
                          {member.dsn || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          <span className="bg-gray-100 px-2 py-1 rounded text-xs font-medium">
                            {member.squad}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {member.rank}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-center font-bold text-white bg-sheriff-red bg-opacity-90">
                          {total}
                        </td>
                        {MONTHS.map(m => (
                          <td key={m} className={`px-4 py-4 whitespace-nowrap text-sm text-center border-l border-gray-100 ${member.stats[m] > 0 ? 'text-gray-900 font-semibold' : 'text-gray-300'}`}>
                            {member.stats[m]}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                  {tableContent.length === 0 && (
                    <tr>
                      <td colSpan={17} className="px-6 py-12 text-center text-gray-500 bg-gray-50">
                        <div className="flex flex-col items-center">
                          <Search size={32} className="text-gray-300 mb-2" />
                          <p>No personnel found matching "{searchTerm}" in {selectedYear}</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="bg-gray-50 px-6 py-3 border-t border-gray-200 text-xs text-gray-500 flex justify-between">
              <span>Showing {tableContent.length} record(s)</span>
              <span>Scroll table horizontally for monthly data</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};