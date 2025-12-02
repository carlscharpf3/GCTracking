import { SquadName, Rank, RosterMember, ArrestStats } from './types';

export const MONTHS = [
  'jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'
];

export const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

export const SQUADS: SquadName[] = [
  'Squad 1', 'Squad 2', 'Squad 3', 'Squad 4', 'Squad 5', 'Squad 6', 'Squad 7', 'HMV'
];

export const RANKS: Rank[] = ['Sergeant', 'Corporal', 'Deputy'];

export const SUPPORTED_YEARS = [2024, 2025, 2026];

// Helper to generate empty stats
export const emptyStats = (): ArrestStats => ({
  jan: 0, feb: 0, mar: 0, apr: 0, may: 0, jun: 0,
  jul: 0, aug: 0, sep: 0, oct: 0, nov: 0, dec: 0
});

// Mock Data Generation for Demo Mode
export const generateMockRoster = (): RosterMember[] => {
  const roster: RosterMember[] = [];
  let idCounter = 1;

  SUPPORTED_YEARS.forEach(year => {
    SQUADS.forEach((squad) => {
      // Determine composition
      const isHMV = squad === 'HMV';
      const hasSgt = !isHMV;
      const deputyCount = isHMV ? 3 : 8;

      if (hasSgt) {
        roster.push({
          id: `user_${year}_${idCounter}`,
          year,
          name: `${squad} Sgt`,
          dsn: `${1000 + idCounter}`,
          rank: 'Sergeant',
          squad,
          stats: generateRandomStats(10, 30),
        });
        idCounter++;
      }

      roster.push({
        id: `user_${year}_${idCounter}`,
        year,
        name: `${squad} Cpl`,
        dsn: `${1000 + idCounter}`,
        rank: 'Corporal',
        squad,
        stats: generateRandomStats(15, 40),
      });
      idCounter++;

      for (let i = 0; i < deputyCount; i++) {
        roster.push({
          id: `user_${year}_${idCounter}`,
          year,
          name: `${squad} Dep ${i + 1}`,
          dsn: `${1000 + idCounter}`,
          rank: 'Deputy',
          squad,
          stats: generateRandomStats(20, 60),
        });
        idCounter++;
      }
    });
  });

  return roster;
};

const generateRandomStats = (min: number, max: number): ArrestStats => {
  const stats = emptyStats();
  for (const month of MONTHS) {
    if (Math.random() > 0.8) {
       stats[month] = 0;
    } else {
       stats[month] = Math.floor(Math.random() * (max - min + 1)) + min;
    }
  }
  return stats;
};