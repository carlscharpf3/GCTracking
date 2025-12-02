import { RosterMember, UserProfile, AppUser, UserRole } from '../types';
import { generateMockRoster, emptyStats, SUPPORTED_YEARS } from '../constants';

const STORAGE_KEY_ROSTER = 'gcso_roster_data_v2'; 
const STORAGE_KEY_YEARS = 'gcso_years_data';
const STORAGE_KEY_USERS = 'gcso_users_data';

class DataService {
  private roster: RosterMember[] = [];
  private years: number[] = [];
  private users: AppUser[] = [];
  private currentUser: UserProfile | null = null;

  constructor() {
    // Check if running in browser environment before accessing localStorage
    if (typeof window !== 'undefined') {
      this.loadFromStorage();
    }
  }

  private loadFromStorage() {
    try {
      // Load Roster
      const storedRoster = localStorage.getItem(STORAGE_KEY_ROSTER);
      if (storedRoster) {
        const parsed = JSON.parse(storedRoster);
        this.roster = parsed.map((m: any) => ({
          ...m,
          year: m.year || 2025
        }));
      } else {
        this.roster = generateMockRoster();
        this.saveRoster();
      }

      // Load Years
      const storedYears = localStorage.getItem(STORAGE_KEY_YEARS);
      if (storedYears) {
        this.years = JSON.parse(storedYears);
      } else {
        this.years = [...SUPPORTED_YEARS];
        this.saveYears();
      }

      // Load Users
      const storedUsers = localStorage.getItem(STORAGE_KEY_USERS);
      if (storedUsers) {
        this.users = JSON.parse(storedUsers);
      } else {
        this.users = [];
        // Initialize with default users if empty
        this.users.push({
          uid: 'admin_1',
          email: 'cscharpf@greenecountymo.gov',
          role: 'admin',
          createdAt: Date.now()
        });
        this.saveUsers();
      }
    } catch (error) {
      console.error("Error loading data from storage", error);
    }
  }

  private saveRoster() {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_ROSTER, JSON.stringify(this.roster));
    }
  }

  private saveYears() {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_YEARS, JSON.stringify(this.years));
    }
  }

  private saveUsers() {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(this.users));
    }
  }

  // --- Auth Simulation ---
  async login(email: string): Promise<UserProfile> {
    await new Promise(resolve => setTimeout(resolve, 600));

    // Normalize email
    const normalizedEmail = email.toLowerCase().trim();

    // Find or Create User
    let appUser = this.users.find(u => u.email.toLowerCase() === normalizedEmail);

    if (!appUser) {
      // Create new user defaulting to viewer
      appUser = {
        uid: `user_${Date.now()}`,
        email: normalizedEmail,
        role: 'viewer',
        createdAt: Date.now()
      };
      this.users.push(appUser);
      this.saveUsers();
    }

    // ENFORCE HARDCODED ADMIN
    if (normalizedEmail === 'cscharpf@greenecountymo.gov') {
      if (appUser.role !== 'admin') {
        appUser.role = 'admin';
        this.saveUsers();
      }
    }

    // Link to Roster
    // Check if any roster member is linked to this email (priority to current year 2025)
    const linkedMember = this.roster.find(
      r => r.linkedEmail && r.linkedEmail.toLowerCase() === normalizedEmail && r.year === 2025
    );

    const userProfile: UserProfile = {
      uid: appUser.uid,
      email: appUser.email,
      role: appUser.role,
      isAdmin: appUser.role === 'admin',
      rosterId: linkedMember?.id
    };

    this.currentUser = userProfile;
    return userProfile;
  }

  async logout(): Promise<void> {
    this.currentUser = null;
  }

  getCurrentUser(): UserProfile | null {
    return this.currentUser;
  }

  // --- User Management Methods ---

  async getUsers(): Promise<AppUser[]> {
    await new Promise(resolve => setTimeout(resolve, 200));
    return [...this.users];
  }

  async addUser(email: string, role: UserRole = 'viewer'): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 300));
    const normalizedEmail = email.toLowerCase().trim();
    
    if (this.users.some(u => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error("User already exists.");
    }

    const newUser: AppUser = {
      uid: `user_${Date.now()}`,
      email: normalizedEmail,
      role: role,
      createdAt: Date.now()
    };
    
    this.users.push(newUser);
    this.saveUsers();
  }

  async addUsers(emails: string[], role: UserRole = 'viewer'): Promise<number> {
    await new Promise(resolve => setTimeout(resolve, 500));
    let addedCount = 0;
    const timestamp = Date.now();

    // Deduplicate input and filter empty
    const normalizedEmails = [...new Set(emails.map(e => e.toLowerCase().trim()).filter(e => e))];

    normalizedEmails.forEach((email, index) => {
      // Check if user already exists
      if (!this.users.some(u => u.email.toLowerCase() === email)) {
        this.users.push({
          uid: `user_${timestamp}_${index}`,
          email: email,
          role: role,
          createdAt: timestamp
        });
        addedCount++;
      }
    });

    if (addedCount > 0) {
      this.saveUsers();
    }
    return addedCount;
  }

  async updateUserRole(uid: string, newRole: UserRole): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 300));
    const user = this.users.find(u => u.uid === uid);
    if (user) {
      // Prevent demoting the hardcoded admin
      if (user.email === 'cscharpf@greenecountymo.gov' && newRole !== 'admin') {
        throw new Error("Cannot change role of primary admin.");
      }
      user.role = newRole;
      this.saveUsers();
    }
  }

  // --- Data Methods ---

  async getAvailableYears(): Promise<number[]> {
    await new Promise(resolve => setTimeout(resolve, 100));
    return [...this.years].sort((a, b) => a - b);
  }

  async addYear(year: number): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 300));
    if (!this.years.includes(year)) {
      this.years.push(year);
      this.years.sort((a, b) => a - b);
      this.saveYears();
    }
  }

  async getRoster(year?: number | 'All'): Promise<RosterMember[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    if (year && year !== 'All') {
      return this.roster.filter(r => r.year === year);
    }
    return [...this.roster];
  }

  async updateMemberStats(memberId: string, stats: any): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 300));
    const index = this.roster.findIndex(r => r.id === memberId);
    if (index !== -1) {
      this.roster[index] = { ...this.roster[index], stats };
      this.saveRoster();
    }
  }

  async addMember(member: Omit<RosterMember, 'id' | 'stats'>): Promise<RosterMember> {
    await new Promise(resolve => setTimeout(resolve, 300));
    const newMember: RosterMember = {
      ...member,
      id: `user_${member.year}_${Date.now()}`,
      stats: emptyStats()
    };
    this.roster.push(newMember);
    this.saveRoster();
    return newMember;
  }

  async addMembers(members: Omit<RosterMember, 'id' | 'stats'>[]): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newMembers = members.map((m, idx) => ({
      ...m,
      id: `user_${m.year}_${Date.now()}_${idx}`,
      stats: emptyStats()
    }));
    this.roster.push(...newMembers);
    this.saveRoster();
  }

  async removeMember(memberId: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 300));
    this.roster = this.roster.filter(r => r.id !== memberId);
    this.saveRoster();
  }

  async removeMembers(memberIds: string[]): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 200));
    this.roster = this.roster.filter(r => !memberIds.includes(r.id));
    this.saveRoster();
  }

  async updateMemberProfile(memberId: string, data: Partial<RosterMember>): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 300));
    const index = this.roster.findIndex(r => r.id === memberId);
    if (index !== -1) {
      this.roster[index] = { ...this.roster[index], ...data };
      this.saveRoster();
    }
  }

  async updateMembers(memberIds: string[], data: Partial<RosterMember>): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 200));
    this.roster = this.roster.map(r => {
      if (memberIds.includes(r.id)) {
        return { ...r, ...data };
      }
      return r;
    });
    this.saveRoster();
  }
}

export const db = new DataService();