import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { MongoClient, Db } from 'mongodb';
import {
  User, PlatformLink, Problem, UserProblemStatus, UserSnapshot, SyncLog,
  DailySyncCounter, Platform, CourseSection, UpdatePost,
} from './types.js';

interface DatabaseSchema {
  users: User[];
  platformLinks: PlatformLink[];
  problems: Problem[];
  courseSections: CourseSection[];
  updates: UpdatePost[];
  userProblemStatus: UserProblemStatus[];
  userSnapshots: UserSnapshot[];
  syncLogs: SyncLog[];
  dailySyncCounters: DailySyncCounter[];
  leaderboardEnabled: boolean;
  leaderboardSettingExplicit?: boolean;
}

class MongoDatabase {
  private data: DatabaseSchema = {
    users: [], platformLinks: [], problems: [], courseSections: [], updates: [],
    userProblemStatus: [], userSnapshots: [], syncLogs: [], dailySyncCounters: [],
    leaderboardEnabled: true,
    leaderboardSettingExplicit: false,
  };
  private client: MongoClient | null = null;
  private mongo: Db | null = null;
  public readonly ready: Promise<void>;

  constructor() { this.ready = this.init(); }

  private async init() {
    const dataDir = path.resolve(process.cwd(), 'data');
    const jsonFile = path.join(dataDir, 'codetrack.json');
    let mongoLoaded = false;

    const uri = process.env.MONGODB_URI;
    if (uri) {
      try {
        this.client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
        await this.client.connect();
        await this.client.db('admin').command({ ping: 1 });
        this.mongo = this.client.db(process.env.MONGODB_DB || 'codetrack');
        const saved = await this.mongo.collection<{ _id: string; data: DatabaseSchema }>('app_state').findOne({ _id: 'main' });
        if (saved?.data) {
          this.data = saved.data as DatabaseSchema;
          mongoLoaded = true;
        }
        console.log('[CodeTrack] Connected to MongoDB Atlas');
      } catch (error) {
        console.error('[CodeTrack] MongoDB connection failed:', error);
        this.mongo = null;
      }
    }

    if (!mongoLoaded && fs.existsSync(jsonFile)) {
      try { this.data = JSON.parse(fs.readFileSync(jsonFile, 'utf-8')); }
      catch (error) { console.error('[CodeTrack] Failed to read local migration data:', error); }
    }

    this.data.users ??= [];
    this.data.platformLinks ??= [];
    this.data.problems ??= [];
    this.data.courseSections ??= [];
    this.data.updates ??= [];
    this.data.userProblemStatus ??= [];
    this.data.userSnapshots ??= [];
    this.data.syncLogs ??= [];
    this.data.dailySyncCounters ??= [];
    this.data.leaderboardEnabled ??= true;

    if (!this.data.leaderboardSettingExplicit) {
      this.data.leaderboardEnabled = true;
      this.data.leaderboardSettingExplicit = false;
    }

    this.seedAdmins();
    this.seedStarterProblems();
    await this.flush();
  }

  private seedAdmins() {
    const configured = (process.env.ADMIN_EMAIL || 'admin@codetrack.dev').toLowerCase();
    const passwordHash = bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'Admin@chintu', 10);

    this.data.users = this.data.users.filter(user =>
      user.email.toLowerCase() !== '24pa1a4501@vishnu.edu.in' &&
      user.email.toLowerCase() !== 'abhilashgedela28@gmail.com'
    );

    const existing = this.data.users.find(user => user.email.toLowerCase() === configured);
    if (existing) {
      existing.role = 'ADMIN';
      existing.passwordHash = passwordHash;
    } else {
      this.data.users.push({
        id: `user_admin_${Math.random().toString(36).slice(2, 9)}`,
        name: 'CodeTrack Administrator',
        email: configured,
        passwordHash,
        role: 'ADMIN',
        createdAt: new Date().toISOString(),
      });
    }
  }

  private seedStarterProblems() {
    const starters: Array<Omit<Problem, 'id' | 'createdAt'>> = [
      { platform: 'LEETCODE', externalId: 'two-sum', title: 'Two Sum', url: 'https://leetcode.com/problems/two-sum/', difficulty: 'Easy', topics: ['Array', 'Hash Table'], category: 'Arrays', youtubeUrl: '', active: true },
      { platform: 'LEETCODE', externalId: 'valid-parentheses', title: 'Valid Parentheses', url: 'https://leetcode.com/problems/valid-parentheses/', difficulty: 'Easy', topics: ['Stack', 'String'], active: true },
      { platform: 'LEETCODE', externalId: 'merge-two-sorted-lists', title: 'Merge Two Sorted Lists', url: 'https://leetcode.com/problems/merge-two-sorted-lists/', difficulty: 'Easy', topics: ['Linked List', 'Recursion'], active: true },
      { platform: 'LEETCODE', externalId: 'maximum-subarray', title: 'Maximum Subarray', url: 'https://leetcode.com/problems/maximum-subarray/', difficulty: 'Medium', topics: ['Array', 'Dynamic Programming'], active: true },
      { platform: 'LEETCODE', externalId: 'longest-substring-without-repeating-characters', title: 'Longest Substring Without Repeating Characters', url: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/', difficulty: 'Medium', topics: ['Hash Table', 'String', 'Sliding Window'], category: 'Strings', youtubeUrl: '', active: true },
      { platform: 'LEETCODE', externalId: 'container-with-most-water', title: 'Container With Most Water', url: 'https://leetcode.com/problems/container-with-most-water/', difficulty: 'Medium', topics: ['Array', 'Two Pointers'], category: 'Two Pointers', youtubeUrl: '', active: true },
      { platform: 'LEETCODE', externalId: 'median-of-two-sorted-arrays', title: 'Median of Two Sorted Arrays', url: 'https://leetcode.com/problems/median-of-two-sorted-arrays/', difficulty: 'Hard', topics: ['Array', 'Binary Search'], active: true },
      { platform: 'LEETCODE', externalId: 'trapping-rain-water', title: 'Trapping Rain Water', url: 'https://leetcode.com/problems/trapping-rain-water/', difficulty: 'Hard', topics: ['Array', 'Two Pointers', 'Stack'], active: true },
    ];
    for (const starter of starters) {
      if (!this.data.problems.some(problem => problem.platform === starter.platform && problem.externalId.toLowerCase() === starter.externalId.toLowerCase())) {
        this.data.problems.push({ ...starter, id: `prob_${Math.random().toString(36).slice(2, 9)}`, createdAt: new Date().toISOString() });
      }
    }
  }

  public async flush() {
    const dataDir = path.resolve(process.cwd(), 'data');
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(path.join(dataDir, 'codetrack.json'), JSON.stringify(this.data, null, 2), 'utf-8');
    if (this.mongo) {
      await this.mongo.collection<{ _id: string; data: DatabaseSchema }>('app_state').updateOne({ _id: 'main' }, { $set: { data: this.data } }, { upsert: true });
    }
  }

  public scheduleFlush() { void this.flush().catch(error => console.error('[CodeTrack] MongoDB save failed:', error)); }
  public findUserByEmail(email: string) { return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase()); }
  public findUserById(id: string) { return this.data.users.find(u => u.id === id); }
  public getAllUsers() { return this.data.users; }
  public createUser(name: string, email: string, passwordHash: string, role: 'USER' | 'ADMIN' = 'USER') {
    if (this.findUserByEmail(email)) throw new Error('Email is already registered');
    const user: User = { id: `usr_${Math.random().toString(36).slice(2, 9)}`, name, email: email.toLowerCase(), passwordHash, role, createdAt: new Date().toISOString() };
    this.data.users.push(user); this.scheduleFlush(); return user;
  }
  public deleteUser(id: string) {
    const user = this.data.users.find(u => u.id === id);
    if (!user) throw new Error('User not found');
    if (user.role === 'ADMIN') throw new Error('Administrator accounts cannot be deleted');
    this.data.users = this.data.users.filter(u => u.id !== id);
    this.data.platformLinks = this.data.platformLinks.filter(l => l.userId !== id);
    this.data.userProblemStatus = this.data.userProblemStatus.filter(s => s.userId !== id);
    this.data.userSnapshots = this.data.userSnapshots.filter(s => s.userId !== id);
    this.data.syncLogs = this.data.syncLogs.filter(s => s.userId !== id);
    this.data.dailySyncCounters = this.data.dailySyncCounters.filter(c => c.userId !== id);
    this.scheduleFlush();
    return user;
  }
  public getLinksForUser(userId: string) { return this.data.platformLinks.filter(l => l.userId === userId); }
  public getLink(userId: string, platform: Platform) { return this.data.platformLinks.find(l => l.userId === userId && l.platform === platform); }
  public findVerifiedLinkByUsername(platform: Platform, username: string) { return this.data.platformLinks.find(l => l.platform === platform && l.verified && l.username.toLowerCase() === username.toLowerCase()); }
  public saveLink(link: PlatformLink) { const index = this.data.platformLinks.findIndex(l => l.userId === link.userId && l.platform === link.platform); if (index >= 0) this.data.platformLinks[index] = link; else this.data.platformLinks.push(link); this.scheduleFlush(); }
  public removeLink(userId: string, platform: Platform) { this.data.platformLinks = this.data.platformLinks.filter(l => !(l.userId === userId && l.platform === platform)); this.scheduleFlush(); }
  public getAllProblems() { return this.data.problems; }
  public findProblemById(id: string) { return this.data.problems.find(p => p.id === id); }
  public findProblemByExternalId(platform: Platform, externalId: string) { return this.data.problems.find(p => p.platform === platform && p.externalId.toLowerCase() === externalId.toLowerCase()); }
  public addProblem(problem: Omit<Problem, 'id' | 'createdAt'>) { if (this.findProblemByExternalId(problem.platform, problem.externalId)) throw new Error(`Problem already exists for ${problem.platform} with identifier ${problem.externalId}`); const item: Problem = { ...problem, id: `prob_${Math.random().toString(36).slice(2, 9)}`, createdAt: new Date().toISOString() }; this.data.problems.push(item); this.scheduleFlush(); return item; }
  public updateProblem(id: string, updates: Partial<Problem>) { const index = this.data.problems.findIndex(p => p.id === id); if (index < 0) throw new Error('Problem not found'); this.data.problems[index] = { ...this.data.problems[index], ...updates }; this.scheduleFlush(); return this.data.problems[index]; }
  public deleteProblem(id: string) { this.data.problems = this.data.problems.filter(p => p.id !== id); this.data.userProblemStatus = this.data.userProblemStatus.filter(s => s.problemId !== id); this.scheduleFlush(); }
  public getAllCourseSections() { return this.data.courseSections; }
  public setCourseSections(sections: CourseSection[]) { this.data.courseSections = sections; return this.flush(); }
  public async upsertCourseSection(section: CourseSection) {
    const index = this.data.courseSections.findIndex(s => s.id === section.id);
    if (index >= 0) this.data.courseSections[index] = section;
    else this.data.courseSections.push(section);
    await this.flush();
    return section;
  }
  public async deleteCourseSection(sectionId: string) {
    this.data.courseSections = this.data.courseSections.filter(s => s.id !== sectionId);
    await this.flush();
  }
  public getAllUpdates() { return [...this.data.updates].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); }
  public addUpdate(update: Omit<UpdatePost, 'id' | 'createdAt'>) { const item: UpdatePost = { ...update, id: `upd_${Math.random().toString(36).slice(2, 9)}`, createdAt: new Date().toISOString() }; this.data.updates = [item, ...this.data.updates]; this.scheduleFlush(); return item; }
  public deleteUpdate(id: string) { this.data.updates = this.data.updates.filter(update => update.id !== id); this.scheduleFlush(); }
  public getUserProblemStatuses(userId: string) { return this.data.userProblemStatus.filter(s => s.userId === userId); }
  public getProblemStatus(userId: string, problemId: string) { return this.data.userProblemStatus.find(s => s.userId === userId && s.problemId === problemId); }
  public markStarted(userId: string, problemId: string) { let status = this.getProblemStatus(userId, problemId); if (!status) { status = { id: `ups_${Math.random().toString(36).slice(2, 9)}`, userId, problemId, status: 'STARTED', startedAt: new Date().toISOString() }; this.data.userProblemStatus.push(status); } else if (status.status !== 'SOLVED') { status.status = 'STARTED'; if (!status.startedAt) status.startedAt = new Date().toISOString(); } this.scheduleFlush(); return status; }
  public markSolved(userId: string, problemId: string, solvedAt?: string) { let status = this.getProblemStatus(userId, problemId); const time = solvedAt || new Date().toISOString(); if (!status) { status = { id: `ups_${Math.random().toString(36).slice(2, 9)}`, userId, problemId, status: 'SOLVED', startedAt: time, solvedAt: time }; this.data.userProblemStatus.push(status); } else { status.status = 'SOLVED'; status.solvedAt = time; if (!status.startedAt) status.startedAt = time; } this.scheduleFlush(); return status; }
  public getSnapshots(userId: string) { return this.data.userSnapshots.filter(s => s.userId === userId).sort((a, b) => a.snapshotDate.localeCompare(b.snapshotDate)); }
  public saveSnapshot(snapshot: Omit<UserSnapshot, 'id' | 'createdAt'>) { const index = this.data.userSnapshots.findIndex(s => s.userId === snapshot.userId && s.platform === snapshot.platform && s.snapshotDate === snapshot.snapshotDate); if (index >= 0) { this.data.userSnapshots[index] = { ...this.data.userSnapshots[index], ...snapshot }; this.scheduleFlush(); return this.data.userSnapshots[index]; } const item: UserSnapshot = { ...snapshot, id: `snap_${Math.random().toString(36).slice(2, 9)}`, createdAt: new Date().toISOString() }; this.data.userSnapshots.push(item); this.scheduleFlush(); return item; }
  public getDailySyncCount(userId: string, day: string) { return this.data.dailySyncCounters.find(c => c.userId === userId && c.day === day)?.count || 0; }
  public incrementDailySyncCount(userId: string, day: string) { let entry = this.data.dailySyncCounters.find(c => c.userId === userId && c.day === day); if (entry) entry.count += 1; else { entry = { userId, day, count: 1 }; this.data.dailySyncCounters.push(entry); } this.scheduleFlush(); return entry.count; }
  public addSyncLog(log: Omit<SyncLog, 'id'>) { const item: SyncLog = { ...log, id: `log_${Math.random().toString(36).slice(2, 9)}` }; this.data.syncLogs.push(item); if (this.data.syncLogs.length > 1000) this.data.syncLogs = this.data.syncLogs.slice(-1000); this.scheduleFlush(); }
  public isLeaderboardEnabled() { return this.data.leaderboardEnabled === true; }
  public setLeaderboardEnabled(enabled: boolean) { this.data.leaderboardEnabled = enabled; this.data.leaderboardSettingExplicit = true; this.scheduleFlush(); }
  public updateUser(id: string, updates: Partial<Pick<User, 'name' | 'email' | 'role' | 'passwordHash'>>) {
    const index = this.data.users.findIndex(user => user.id === id);
    if (index < 0) throw new Error('User not found');

    if (updates.email) {
      const existing = this.data.users.find(user => user.id !== id && user.email.toLowerCase() === updates.email!.toLowerCase());
      if (existing) throw new Error('Email is already registered to another user');
    }

    this.data.users[index] = { ...this.data.users[index], ...updates, email: updates.email?.toLowerCase() || this.data.users[index].email };
    this.scheduleFlush();
    return this.data.users[index];
  }
}

export const mongoDb = new MongoDatabase();
