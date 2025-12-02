export type Rank = 'Sergeant' | 'Corporal' | 'Deputy';
export type SquadName = 'Squad 1' | 'Squad 2' | 'Squad 3' | 'Squad 4' | 'Squad 5' | 'Squad 6' | 'Squad 7' | 'HMV';
export type YearOption = number | 'All';

export interface ArrestStats {
  jan: number;
  feb: number;
  mar: number;
  apr: number;
  may: number;
  jun: number;
  jul: number;
  aug: number;
  sep: number;
  oct: number;
  nov: number;
  dec: number;
  [key: string]: number;
}

export interface RosterMember {
  id: string;
  year: number;
  name: string;
  dsn: string; // Badge/ID Number
  rank: Rank;
  squad: SquadName;
  stats: ArrestStats;
  userId?: string; // Links to an Auth User ID
  linkedEmail?: string;
}

export type UserRole = 'admin' | 'viewer';

export interface AppUser {
  uid: string;
  email: string;
  role: UserRole;
  createdAt: number;
}

export interface UserProfile {
  uid: string;
  email: string;
  isAdmin: boolean;
  role: UserRole;
  rosterId?: string; // Links to a RosterMember
}

export interface DashboardStats {
  totalArrestsYTD: number;
  topSquad: string;
  topDeputy: string;
  topCorporal: string;
  topSergeant: string;
  monthlyTrend: { name: string; [key: string]: number | string }[];
  squadComparison: { name: string; arrests: number }[];
}