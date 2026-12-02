import { db } from '../db.js';
import { Platform } from '../types.js';
import { PlatformSubmission, RateLimitedException, PlatformUnavailableException } from '../connectors/types.js';
import { leetcodeConnector } from '../connectors/leetcode.js';
import { codeforcesConnector } from '../connectors/codeforces.js';
import { geeksforgeeksConnector } from '../connectors/geeksforgeeks.js';
import { snapshotService } from './snapshotService.js';

interface CachedSubmissions {
  timestamp: number;
  submissions: PlatformSubmission[];
}

export class SyncService {
  // 90-second cache per (platform, username)
  private submissionCache = new Map<string, CachedSubmissions>();
  private readonly CACHE_TTL_MS = 90 * 1000;

  // Active sync locks per user to prevent concurrent double-clicks
  private activeSyncLocks = new Set<string>();

  // Global outgoing throttles
  private lastLeetCodeCall = 0;
  private lastCodeforcesCall = 0;
  private lastGeeksforGeeksCall = 0;
  private readonly LEETCODE_MIN_INTERVAL_MS = 1000; // 1.0 second
  private readonly CODEFORCES_MIN_INTERVAL_MS = 2100; // 2.1 seconds
  private readonly GEEKSFORGEEKS_MIN_INTERVAL_MS = 1500; // 1.5 seconds

  private async throttle(platform: Platform) {
    const now = Date.now();
    if (platform === 'LEETCODE') {
      const wait = this.LEETCODE_MIN_INTERVAL_MS - (now - this.lastLeetCodeCall);
      if (wait > 0) {
        await new Promise(res => setTimeout(res, wait));
      }
      this.lastLeetCodeCall = Date.now();
    } else if (platform === 'CODEFORCES') {
      const wait = this.CODEFORCES_MIN_INTERVAL_MS - (now - this.lastCodeforcesCall);
      if (wait > 0) {
        await new Promise(res => setTimeout(res, wait));
      }
      this.lastCodeforcesCall = Date.now();
    } else {
      const wait = this.GEEKSFORGEEKS_MIN_INTERVAL_MS - (now - this.lastGeeksforGeeksCall);
      if (wait > 0) {
        await new Promise(res => setTimeout(res, wait));
      }
      this.lastGeeksforGeeksCall = Date.now();
    }
  }

  public getRemainingCooldown(userId: string): number {
    const links = db.getLinksForUser(userId);
    let latestSync = 0;
    for (const link of links) {
      if (link.lastSyncedAt) {
        const time = new Date(link.lastSyncedAt).getTime();
        if (time > latestSync) latestSync = time;
      }
    }
    const elapsed = Date.now() - latestSync;
    const cooldownMs = 45 * 1000;
    if (elapsed < cooldownMs) {
      return Math.ceil((cooldownMs - elapsed) / 1000);
    }
    return 0;
  }

  public async syncUserSubmissions(userId: string, targetProblemId?: string): Promise<{
    success: boolean;
    totalChecked: number;
    newlySolved: string[];
    message: string;
    remainingCooldown: number;
  }> {
    // 1. Lock check to prevent concurrent double clicks
    if (this.activeSyncLocks.has(userId)) {
      throw new Error('A sync operation is already in progress for your account. Please wait.');
    }

    // 2. Cooldown check (45 seconds)
    const remainingSeconds = this.getRemainingCooldown(userId);
    if (remainingSeconds > 0) {
      const err: any = new Error(`Rate limit cooldown: Please wait ${remainingSeconds}s before syncing again.`);
      err.status = 429;
      err.remainingSeconds = remainingSeconds;
      throw err;
    }

    // 3. Daily quota check (50 syncs / day)
    const today = new Date().toISOString().split('T')[0];
    const dailyCount = db.getDailySyncCount(userId, today);
    if (dailyCount >= 50) {
      const err: any = new Error('Daily sync quota reached (50 syncs per day). Quota resets tomorrow.');
      err.status = 429;
      err.dailyLimitReached = true;
      throw err;
    }

    // Check if user has any verified links
    const userLinks = db.getLinksForUser(userId).filter(l => l.verified);
    if (userLinks.length === 0) {
      throw new Error('No verified LeetCode account found. Connect and verify LeetCode from the Dashboard first.');
    }

    // Acquire lock
    this.activeSyncLocks.add(userId);

    try {
      const nowIso = new Date().toISOString();
      const newlySolvedTitles: string[] = [];
      let totalCheckedCount = 0;

      let problemsToCheck = db.getAllProblems().filter(p => p.active);
      if (targetProblemId) {
        problemsToCheck = problemsToCheck.filter(p => p.id === targetProblemId);
      }

      for (const link of userLinks) {
        const platformProblems = problemsToCheck.filter(p => p.platform === link.platform);
        if (platformProblems.length === 0) continue;

        const cacheKey = `${link.platform}_${link.username.toLowerCase()}`;
        const cached = this.submissionCache.get(cacheKey);
        let submissions: PlatformSubmission[];

        if (cached && Date.now() - cached.timestamp < this.CACHE_TTL_MS) {
          submissions = cached.submissions;
        } else {
          await this.throttle(link.platform);
          try {
            if (link.platform === 'LEETCODE') {
              submissions = await leetcodeConnector.fetchRecentSubmissions(link.username);
            } else if (link.platform === 'CODEFORCES') {
              submissions = await codeforcesConnector.fetchRecentSubmissions(link.username);
            } else {
              submissions = await geeksforgeeksConnector.fetchRecentSubmissions(link.username);
            }
            this.submissionCache.set(cacheKey, { timestamp: Date.now(), submissions });
          } catch (fetchErr: unknown) {
            console.error(`Error fetching submissions for ${link.platform}:`, fetchErr);
            if (fetchErr instanceof RateLimitedException) {
              throw new Error(`${link.platform} rate limit encountered. Try again in a minute.`);
            }
            throw new Error(`Failed to contact ${link.platform}. Your problem statuses were preserved.`);
          }
        }

        const submissionMap = new Map<string, PlatformSubmission>();
        for (const submission of submissions) {
          submissionMap.set(submission.identifier.toLowerCase(), submission);
        }

        for (const problem of platformProblems) {
          totalCheckedCount++;
          const currentStatus = db.getProblemStatus(userId, problem.id);
          if (currentStatus?.status === 'SOLVED') continue;

          const match = submissionMap.get(problem.externalId.toLowerCase());
          if (match) {
            const solvedTime = new Date(match.timestamp * 1000).toISOString();
            db.markSolved(userId, problem.id, solvedTime);
            newlySolvedTitles.push(problem.title);
          }
        }

        link.lastSyncedAt = nowIso;
        db.saveLink(link);
      }

      const today = new Date().toISOString().split('T')[0];
      db.incrementDailySyncCount(userId, today);
      db.addSyncLog({
        userId,
        requestedAt: nowIso,
        result: {
          status: 'SUCCESS',
          message: `Checked ${totalCheckedCount} problems, ${newlySolvedTitles.length} newly marked solved.`,
          newlySolvedCount: newlySolvedTitles.length,
          newlySolvedTitles,
        },
      });

      if (newlySolvedTitles.length > 0) {
        for (const link of userLinks) {
          snapshotService.recordSnapshotForUserPlatform(userId, link.platform).catch(() => {});
        }
      }

      return {
        success: true,
        totalChecked: totalCheckedCount,
        newlySolved: newlySolvedTitles,
        message: newlySolvedTitles.length > 0
          ? `Synced successfully! Newly solved: ${newlySolvedTitles.join(', ')}`
          : 'Sync completed. No new accepted submissions found.',
        remainingCooldown: 45,
      };
    } finally {
      // Release lock
      this.activeSyncLocks.delete(userId);
    }
  }
}

// Export the singleton sync service required by the API server.
export const syncService = new SyncService();
