export type Platform = 'LEETCODE' | 'CODEFORCES' | 'GEEKSFORGEEKS';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type ProblemStatus = 'UNSOLVED' | 'STARTED' | 'SOLVED';
export type CourseSectionType = 'TEXT' | 'PRACTICE';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
  createdAt: string;
}

export interface PlatformLink {
  id: string;
  userId: string;
  platform: Platform;
  username: string;
  verificationCode?: string;
  codeExpiresAt?: string;
  verified: boolean;
  verifiedAt?: string;
  lastSyncedAt?: string;
}

export interface CourseChapter {
  id: string;
  title: string;
  type: CourseSectionType;
  content?: string;
  problemUrl?: string;
  youtubeUrl?: string;
}

export interface CourseSection {
  id: string;
  title: string;
  description?: string;
  type: CourseSectionType;
  chapters: CourseChapter[];
}

export interface UpdatePost {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  createdBy?: string;
}

export interface Problem {
  id: string;
  platform: Platform;
  externalId: string;
  title: string;
  url: string;
  difficulty: Difficulty;
  topics: string[];
  category?: string;
  youtubeUrl?: string;
  active: boolean;
  userStatus: ProblemStatus;
  startedAt?: string;
  solvedAt?: string;
}

export interface UserSnapshot {
  id: string;
  userId: string;
  platform: Platform;
  snapshotDate: string;
  totalSolved: number;
  easy: number;
  medium: number;
  hard: number;
  rating?: number;
  contests?: number;
}

export interface DashboardData {
  empty: boolean;
  user?: { id: string; name: string; email: string };
  links: PlatformLink[];
  platformStats: Array<{
    platform: Platform;
    username: string;
    stats: {
      totalSolved: number;
      easy: number;
      medium: number;
      hard: number;
      rating?: number;
      contests?: number;
      submissionCalendar?: Record<string, number>;
      tagCounts?: Record<string, number>;
    };
  }>;
  practiceStats: {
    totalSolved: number;
    easy: number;
    medium: number;
    hard: number;
    totalAvailable: number;
  };
  streaks: {
    currentStreak: number;
    longestStreak: number;
  };
  snapshots: UserSnapshot[];
  calendarHeatmap: Record<string, number>;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  solvedCount: number;
  easy: number;
  medium: number;
  hard: number;
  latestSolvedAt: string | null;
}

export interface LeaderboardResponse {
  enabled: boolean;
  entries: LeaderboardEntry[];
  currentUserRank: number | null;
  currentUserSolvedCount: number;
  totalUsers: number;
}
