export type Role = 'USER' | 'ADMIN';
export type Platform = 'LEETCODE' | 'CODEFORCES' | 'GEEKSFORGEEKS';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type ProblemStatus = 'STARTED' | 'SOLVED';
export type CourseSectionType = 'TEXT' | 'PRACTICE';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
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

export interface Problem {
  id: string;
  platform: Platform;
  externalId: string; // LeetCode slug, Codeforces 'contestId_index' e.g. '4_A'
  title: string;
  url: string;
  difficulty: Difficulty;
  topics: string[];
  category?: string;
  youtubeUrl?: string;
  active: boolean;
  createdBy?: string;
  createdAt: string;
}

export interface UserProblemStatus {
  id: string;
  userId: string;
  problemId: string;
  status: ProblemStatus;
  startedAt?: string;
  solvedAt?: string;
}

export interface UserSnapshot {
  id: string;
  userId: string;
  platform: Platform;
  snapshotDate: string; // YYYY-MM-DD
  totalSolved: number;
  easy: number;
  medium: number;
  hard: number;
  rating?: number;
  contests?: number;
  createdAt: string;
}

export interface SyncLog {
  id: string;
  userId: string;
  requestedAt: string;
  result: {
    status: 'SUCCESS' | 'RATE_LIMITED' | 'FAILED';
    message: string;
    newlySolvedCount?: number;
    newlySolvedTitles?: string[];
  };
}

export interface DailySyncCounter {
  userId: string;
  day: string; // YYYY-MM-DD
  count: number;
}

export interface UpdatePost {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  createdBy?: string;
}
