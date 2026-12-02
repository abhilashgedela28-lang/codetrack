import {
  PlatformConnector,
  PlatformProfile,
  PlatformStats,
  PlatformSubmission,
  PlatformQuestionDetails,
  PlatformUnavailableException,
  UserNotFoundException,
} from './types.js';

const decodeHtml = (value: string) => value
  .replace(/\\u0026/g, '&')
  .replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/<[^>]*>/g, ' ')
  .replace(/\\n/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

export class GeeksforGeeksConnector implements PlatformConnector {
  private profileUrl(username: string) {
    return `https://www.geeksforgeeks.org/user/${encodeURIComponent(username)}/`;
  }

  async validateAccount(username: string): Promise<boolean> {
    try {
      const response = await fetch(this.profileUrl(username), {
        headers: { 'User-Agent': 'CodeTrack/1.0', Accept: 'text/html' },
        signal: AbortSignal.timeout(15000),
      });
      if (response.status === 404) return false;
      if (!response.ok) throw new PlatformUnavailableException(`GeeksforGeeks returned HTTP ${response.status}`);
      const html = await response.text();
      const notFound = /user does not exist|profile not found|404 page/i.test(html);
      return !notFound && html.toLowerCase().includes(encodeURIComponent(username).toLowerCase()) || /articleCount/.test(html);
    } catch (error) {
      if (error instanceof PlatformUnavailableException) throw error;
      throw new PlatformUnavailableException('Could not connect to GeeksforGeeks');
    }
  }

  async fetchProfile(username: string): Promise<PlatformProfile> {
    const response = await fetch(this.profileUrl(username), {
      headers: { 'User-Agent': 'CodeTrack/1.0', Accept: 'text/html' },
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 404) throw new UserNotFoundException(`GeeksforGeeks user '${username}' was not found.`);
    if (!response.ok) throw new PlatformUnavailableException(`GeeksforGeeks returned HTTP ${response.status}`);

    const html = await response.text();
    const bioMatch = html.match(/"bio_snippet":"([^"]*)"/i);
    const nameMatch = html.match(/"name":"([^"]+)"/i);
    const fieldsForVerification = [decodeHtml(bioMatch?.[1] || ''), decodeHtml(nameMatch?.[1] || ''), html];

    return { username, fieldsForVerification, realName: decodeHtml(nameMatch?.[1] || '') || undefined };
  }

  async fetchRecentSubmissions(username: string): Promise<PlatformSubmission[]> {
    const html = await (await fetch(this.profileUrl(username), {
      headers: { 'User-Agent': 'CodeTrack/1.0', Accept: 'text/html' },
      signal: AbortSignal.timeout(15000),
    })).text();

    const submissions: PlatformSubmission[] = [];
    const seen = new Set<string>();
    const problemLinks = html.matchAll(/https?:\\?\/\\?\/www\.geeksforgeeks\.org\\?\/problems\\?\/([^/?"\\]+)|\/problems\/([^/?"\\]+)/gi);

    for (const match of problemLinks) {
      const identifier = decodeHtml(match[1] || match[2] || '').replace(/[^a-z0-9-]/gi, '').toLowerCase();
      if (!identifier || seen.has(identifier)) continue;
      seen.add(identifier);
      submissions.push({
        id: `gfg_${identifier}`,
        title: identifier,
        identifier,
        timestamp: Math.floor(Date.now() / 1000),
        verdict: 'ACCEPTED',
      });
    }

    return submissions;
  }

  async fetchStats(username: string): Promise<PlatformStats> {
    const profile = await this.fetchProfile(username);
    const html = profile.fieldsForVerification[2] || '';
    const solvedMatch = html.match(/(?:\\?"|&quot;)total_problems_solved(?:\\?"|&quot;)\s*:\s*(\d+)/i)
      || html.match(/total_problems_solved\s*[=:]\s*(\d+)/i);
    const scoreMatch = html.match(/(?:\\?"|&quot;)score(?:\\?"|&quot;)\s*:\s*(\d+)/i)
      || html.match(/(?:^|[^a-z])score\s*[:=]\s*(\d+)/i);
    const totalSolved = solvedMatch ? Number(solvedMatch[1]) : 0;

    return {
      totalSolved,
      easy: 0,
      medium: 0,
      hard: 0,
      rating: scoreMatch ? Number(scoreMatch[1]) : undefined,
      submissionCalendar: {},
      tagCounts: {},
    };
  }

  async fetchQuestion(identifier: string): Promise<PlatformQuestionDetails | null> {
    try {
      const response = await fetch(`https://www.geeksforgeeks.org/problems/${encodeURIComponent(identifier)}/`, {
        headers: { 'User-Agent': 'CodeTrack/1.0', Accept: 'text/html' },
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) return null;
      const html = await response.text();
      const titleMatch = html.match(/<title[^>]*>([^<]+)</i);
      const title = decodeHtml(titleMatch?.[1]?.split('|')[0] || '').replace(/\s*[-–]\s*GeeksforGeeks.*$/i, '').trim();
      const difficultyText = html.match(/(easy|medium|hard)/i)?.[1]?.toLowerCase();
      const difficulty = difficultyText === 'easy' ? 'Easy' : difficultyText === 'hard' ? 'Hard' : 'Medium';
      const tags = [...html.matchAll(/"tags"\s*:\s*\[([^\]]+)\]/gi)].flatMap(match =>
        [...match[1].matchAll(/"([^"]+)"/g)].map(tag => decodeHtml(tag[1]))
      );
      return { title: title || identifier, difficulty, topics: [...new Set(tags)].slice(0, 12) };
    } catch {
      return null;
    }
  }
}

export const geeksforgeeksConnector = new GeeksforGeeksConnector();
