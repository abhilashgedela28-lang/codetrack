import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { Problem, Platform, Difficulty } from '../types/client.js';
import { ExternalLink, RefreshCw, CheckCircle2, Clock, AlertCircle, Search, Filter, ShieldAlert, ChevronDown, Pencil, ArrowUp, ArrowDown } from 'lucide-react';
import { apiFetch } from '../utils/api.js';

interface PracticeProps {
  onNavigate: (tab: string) => void;
}

export const Practice: React.FC<PracticeProps> = ({ onNavigate }) => {
  const { links, user } = useAuth();
  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  const [problems, setProblems] = useState<Problem[]>([]);
  const [allTopics, setAllTopics] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncTargetId, setSyncTargetId] = useState<string | null>(null);

  // Filters
  const [selectedPlatform, setSelectedPlatform] = useState<string>('ALL');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('ALL');
  const [selectedTopic, setSelectedTopic] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalProblems, setTotalProblems] = useState<number>(0);

  // Rate Limiting & Cooldowns
  const [remainingCooldown, setRemainingCooldown] = useState<number>(0);
  const [dailySyncCount, setDailySyncCount] = useState<number>(0);
  const [dailyLimit, setDailyLimit] = useState<number>(50);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const verifiedLeetcode = links.find(l => l.platform === 'LEETCODE' && l.verified);
  const hasAnyVerified = Boolean(verifiedLeetcode);

  // Fetch Cooldown status
  const fetchCooldown = async () => {
    try {
      const res = await apiFetch('/api/practice/cooldown');
      if (res.ok) {
        const data = await res.json();
        setDailySyncCount(data.dailyCount || 0);
        setDailyLimit(data.dailyLimit || 50);
        if (data.remainingSeconds > 0) {
          startCountdown(data.remainingSeconds);
        }
      }
    } catch {
      // ignore
    }
  };

  const startCountdown = (seconds: number) => {
    setRemainingCooldown(seconds);
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    countdownIntervalRef.current = setInterval(() => {
      setRemainingCooldown(prev => {
        if (prev <= 1) {
          if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    fetchCooldown();
    return () => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, []);

  const loadProblems = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: '1',
        limit: '1000'
      });
      if (selectedPlatform !== 'ALL') params.set('platform', selectedPlatform);
      if (selectedDifficulty !== 'ALL') params.set('difficulty', selectedDifficulty);
      if (selectedTopic !== 'ALL') params.set('topic', selectedTopic);
      if (selectedStatus !== 'ALL') params.set('status', selectedStatus);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const res = await apiFetch(`/api/practice/problems?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setProblems(data.problems);
        setTotalPages(data.pagination.totalPages);
        setTotalProblems(data.pagination.total);
        if (data.allTopics) setAllTopics(data.allTopics);
      }
    } catch (err) {
      console.error('Error fetching problems:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProblems();
  }, [selectedPlatform, selectedDifficulty, selectedTopic, selectedStatus, currentPage]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    loadProblems();
  };

  const handleSolve = async (problem: Problem) => {
    // Open real problem URL in new tab immediately
    window.open(problem.url, '_blank', 'noopener,noreferrer');

    // Record 'started' status in database
    try {
      await apiFetch(`/api/practice/solve/${problem.id}`, { method: 'POST' });
      setProblems(prev =>
        prev.map(p =>
          p.id === problem.id && p.userStatus !== 'SOLVED'
            ? { ...p, userStatus: 'STARTED', startedAt: new Date().toISOString() }
            : p
        )
      );
    } catch (err) {
      console.warn('Failed to record started timestamp:', err);
    }
  };

  const handleSync = async (problemId?: string) => {
    if (!hasAnyVerified) {
      setToastMessage({
        type: 'info',
        text: 'You must link and verify your LeetCode account in your Profile before syncing.'
      });
      return;
    }

    if (remainingCooldown > 0) {
      setToastMessage({
        type: 'error',
        text: `Sync rate limit: Please wait ${remainingCooldown}s before syncing again.`
      });
      return;
    }

    setSyncing(true);
    setSyncTargetId(problemId || null);

    try {
      const res = await apiFetch('/api/practice/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ problemId })
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 429 && data.remainingSeconds) {
          startCountdown(data.remainingSeconds);
        }
        throw new Error(data.error || 'Sync failed.');
      }

      setToastMessage({
        type: 'success',
        text: data.message
      });

      if (data.remainingCooldown) {
        startCountdown(data.remainingCooldown);
      }
      setDailySyncCount(prev => prev + 1);

      // Reload problems to reflect newly solved statuses
      await loadProblems();
    } catch (err: unknown) {
      const error = err as Error;
      setToastMessage({
        type: 'error',
        text: error.message
      });
    } finally {
      setSyncing(false);
      setSyncTargetId(null);
    }
  };

  const handleMarkSolved = async (problem: Problem) => {
    try {
      const res = await apiFetch(`/api/practice/mark-solved/${problem.id}`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update problem status.');
      setProblems(prev => prev.map(p => (p.id === problem.id ? { ...p, userStatus: 'SOLVED', solvedAt: new Date().toISOString() } : p)));
      setToastMessage({ type: 'success', text: `${problem.title} marked as solved.` });
    } catch (err) {
      setToastMessage({ type: 'error', text: (err as Error).message });
    }
  };

  const difficultyBadge = (diff: Difficulty) => {
    switch (diff) {
      case 'Easy':
        return <span className="text-emerald-700 font-medium text-xs">Easy</span>;
      case 'Medium':
        return <span className="text-amber-700 font-medium text-xs">Medium</span>;
      case 'Hard':
        return <span className="text-rose-700 font-medium text-xs">Hard</span>;
    }
  };

  // Group problems by category, then by subsection/topic for a nested practice display.
  const conceptGroups = problems.reduce<Record<string, Record<string, Problem[]>>>((groups, problem) => {
    const category = problem.category || problem.topics?.[0] || 'General';
    const subtopic = problem.topics?.find(topic => topic !== category) || 'General';
    if (!groups[category]) groups[category] = {};
    if (!groups[category][subtopic]) groups[category][subtopic] = [];
    groups[category][subtopic].push(problem);
    return groups;
  }, {});

  const [subtopicOrder, setSubtopicOrder] = useState<Record<string, string[]>>(() => {
    try { return JSON.parse(localStorage.getItem('codetrack-subtopic-order') || '{}'); }
    catch { return {}; }
  });

  const updateSectionName = async (category: string, subtopic: string | null, newName: string) => {
    if (!isAdmin || !newName.trim()) return;
    const name = newName.trim();
    const categoryProblems = subtopic
      ? (conceptGroups[category][subtopic] || [])
      : problems.filter(problem => (problem.category || problem.topics?.[0] || 'General') === category);

    try {
      await Promise.all(categoryProblems.map(async problem => {
        const nextCategory = subtopic ? category : name;
        const nextSubtopic = subtopic ? name : (problem.topics?.find(topic => topic !== category) || 'General');
        const topics = Array.from(new Set([nextCategory, nextSubtopic].filter(topic => topic && topic !== 'General')));
        const res = await apiFetch(`/api/admin/problems/${problem.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: problem.title,
            difficulty: problem.difficulty,
            topics,
            category: nextCategory,
            youtubeUrl: problem.youtubeUrl || '',
            active: problem.active,
            url: problem.url,
          }),
        });
        if (!res.ok) throw new Error('Unable to update one or more practice sections');
      }));
      setToastMessage({ type: 'success', text: subtopic ? 'Subsection renamed.' : 'Section renamed.' });
      await loadProblems();
    } catch (error) {
      setToastMessage({ type: 'error', text: (error as Error).message });
    }
  };

  const renameSection = (category: string) => {
    const value = window.prompt('Rename section', category)?.trim();
    if (value && value !== category) void updateSectionName(category, null, value);
  };

  const renameSubtopic = (category: string, subtopic: string) => {
    const value = window.prompt('Rename subsection', subtopic)?.trim();
    if (value && value !== subtopic) void updateSectionName(category, subtopic, value);
  };

  const orderedSubtopics = (category: string, subtopics: Record<string, Problem[]>) => {
    const names = Object.keys(subtopics);
    const saved = subtopicOrder[category] || [];
    return [...names].sort((a, b) => {
      const ai = saved.indexOf(a);
      const bi = saved.indexOf(b);
      if (ai === -1 && bi === -1) return names.indexOf(a) - names.indexOf(b);
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    });
  };

  const moveSubtopic = (category: string, subtopic: string, direction: -1 | 1) => {
    if (!isAdmin) return;
    const names = orderedSubtopics(category, conceptGroups[category]);
    const index = names.indexOf(subtopic);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= names.length) return;
    [names[index], names[nextIndex]] = [names[nextIndex], names[index]];
    const next = { ...subtopicOrder, [category]: names };
    setSubtopicOrder(next);
    localStorage.setItem('codetrack-subtopic-order', JSON.stringify(next));
  };

  // Reorder problems within a subtopic
  const handleReorder = async (subtopic: string, fromIndex: number, toIndex: number) => {
    const subtopicProblems = conceptGroups[problems[0].category || 'General'][subtopic];
    const updatedProblems = Array.from(subtopicProblems);
    const [movedProblem] = updatedProblems.splice(fromIndex, 1);
    updatedProblems.splice(toIndex, 0, movedProblem);

    // Update local state optimistically
    setProblems(prev =>
      prev.map(p => (p.id === movedProblem.id ? { ...p, topics: updatedProblems.map(problem => problem.topics?.[0]).filter(Boolean) as string[] } : p))
    );

    try {
      // Send new order to server
      await apiFetch(`/api/admin/problems/reorder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemId: movedProblem.id,
          newOrder: updatedProblems.map(prob => prob.id),
        }),
      });
      setToastMessage({ type: 'success', text: 'Problems reordered successfully.' });
    } catch (error) {
      setToastMessage({ type: 'error', text: 'Failed to reorder problems. Please try again.' });
      // Revert local state on error
      setProblems(prev => prev.map(p => (p.id === movedProblem.id ? { ...p, topics: subtopicProblems } : p)));
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Practice Problems</h1>
          <p className="text-xs text-slate-500 mt-1">
            Solve problems on LeetCode, then sync accepted submissions.
          </p>
        </div>

        {/* Sync All action and Cooldown Counter */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="text-xs text-slate-500 font-mono hidden sm:block">
            Daily Syncs: <strong className="text-slate-800">{dailySyncCount}</strong>/{dailyLimit}
          </div>
          <button
            onClick={() => handleSync()}
            disabled={syncing || remainingCooldown > 0}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 shadow-xs whitespace-nowrap ${
              remainingCooldown > 0
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing
              ? 'Syncing Submissions...'
              : remainingCooldown > 0
              ? `Cooldown (${remainingCooldown}s)`
              : 'Sync All Problems'}
          </button>
        </div>
      </div>

      {/* Unverified Warning Banner if no verified account */}
      {!hasAnyVerified && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Platform verification required:</strong> Link and verify your LeetCode account to enable submission checking.
            </span>
          </div>
          <button
            onClick={() => onNavigate('dashboard')}
            className="px-3 py-1.5 font-medium bg-amber-600 hover:bg-amber-700 text-white rounded-md whitespace-nowrap self-start sm:self-auto"
          >
            Go to Dashboard
          </button>
        </div>
      )}

      {/* Toast Alert */}
      {toastMessage && (
        <div
          className={`p-3.5 rounded-lg border text-xs flex items-center justify-between gap-3 ${
            toastMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : toastMessage.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-blue-50 border-blue-200 text-blue-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {toastMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-slate-600 font-semibold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search problem title, slug, or topics..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 bg-slate-50"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          {/* Platform Filter */}
          <select
            value={selectedPlatform}
            onChange={e => {
              setSelectedPlatform(e.target.value);
              setCurrentPage(1);
            }}
            className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-900"
          >
            <option value="ALL">All Platforms</option>
            <option value="LEETCODE">LeetCode</option>
          </select>

          {/* Difficulty Filter */}
          <select
            value={selectedDifficulty}
            onChange={e => {
              setSelectedDifficulty(e.target.value);
              setCurrentPage(1);
            }}
            className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-900"
          >
            <option value="ALL">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={e => {
              setSelectedStatus(e.target.value);
              setCurrentPage(1);
            }}
            className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-900"
          >
            <option value="ALL">All Statuses</option>
            <option value="UNSOLVED">Unsolved Only</option>
            <option value="SOLVED">Solved Only</option>
          </select>

          {/* Topic Filter */}
          <select
            value={selectedTopic}
            onChange={e => {
              setSelectedTopic(e.target.value);
              setCurrentPage(1);
            }}
            className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-900 max-w-[180px] truncate"
          >
            <option value="ALL">All Topics</option>
            {allTopics.map(t => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <span className="ml-auto text-slate-400 font-mono">
            {totalProblems} problem{totalProblems === 1 ? '' : 's'} found
          </span>
        </div>
      </div>

      {/* Duplicate table intentionally omitted: problems are shown only in topic dropdowns below. */}

      {/* Helpful note about LeetCode public submissions limit */}
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 leading-relaxed">
        <strong className="text-slate-800">Note on LeetCode Sync:</strong> LeetCode makes the latest ~20 accepted submissions publicly readable without personal session credentials. If a problem was solved long ago, re-submitting an accepted solution will immediately bring it to the top of your recent list for synchronization.
      </div>

      {/* Topic dropdowns */}
      {!loading && problems.length > 0 && (
        <div className="space-y-4">
          {Object.entries(conceptGroups).map(([category, subtopics], categoryIndex) => (
            <details key={category} open={categoryIndex === 0} className="group/category rounded-2xl border border-slate-700/80 bg-slate-900/80 overflow-hidden shadow-lg shadow-black/10 hover:border-indigo-500/50 transition-colors">
              <summary className="cursor-pointer list-none px-4 sm:px-5 py-4 flex items-center justify-between gap-3 select-none">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-2 h-8 rounded-full bg-gradient-to-b from-indigo-400 to-cyan-400 shrink-0" />
                  <div className="min-w-0">
                    <h2 className="font-bold text-sm sm:text-base text-slate-100 truncate">{category}</h2>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {Object.keys(subtopics).length} subsection(s) · {Object.values(subtopics).flat().length} problem(s)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={(event) => { event.preventDefault(); renameSection(category); }}
                      className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
                      aria-label={`Rename ${category} section`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}
                  <ChevronDown className="w-5 h-5 text-slate-400 shrink-0 transition-transform group-open/category:rotate-180" />
                </div>
              </summary>

              <div className="border-t border-slate-700/70 p-3 sm:p-4 space-y-3">
                {orderedSubtopics(category, subtopics).map(subtopic => {
                  const subtopicProblems = subtopics[subtopic];
                  return (
                  <details key={subtopic} open={subtopic === orderedSubtopics(category, subtopics)[0]} className="group/subtopic rounded-xl border border-slate-700/80 bg-slate-950/50 overflow-hidden">
                    <summary className="cursor-pointer list-none px-4 py-3 flex items-center justify-between gap-3 select-none bg-slate-800/40 hover:bg-slate-800/70 transition-colors">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" />
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-slate-100 truncate">{subtopic}</h3>
                          <p className="text-[10px] text-slate-400 mt-0.5">{subtopicProblems.length} practice problem(s)</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isAdmin && (
                          <>
                            <button type="button" onClick={(event) => { event.preventDefault(); moveSubtopic(category, subtopic, -1); }} className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10" aria-label={`Move ${subtopic} up`}><ArrowUp className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={(event) => { event.preventDefault(); moveSubtopic(category, subtopic, 1); }} className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10" aria-label={`Move ${subtopic} down`}><ArrowDown className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={(event) => { event.preventDefault(); renameSubtopic(category, subtopic); }} className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10" aria-label={`Rename ${subtopic} subsection`}><Pencil className="w-3.5 h-3.5" /></button>
                          </>
                        )}
                        <ChevronDown className="w-4 h-4 text-slate-400 transition-transform group-open/subtopic:rotate-180" />
                      </div>
                    </summary>

                    <div className="divide-y divide-slate-800">
                      {subtopicProblems.map(problem => (
                        <div key={problem.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-800/60 transition-colors">
                          <div className="min-w-0">
                            <a href={problem.url} target="_blank" rel="noreferrer" className="font-semibold text-sm text-slate-100 hover:text-indigo-400 transition-colors">{problem.title}</a>
                            <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                              <span className={problem.difficulty === 'Easy' ? 'text-emerald-400' : problem.difficulty === 'Medium' ? 'text-amber-400' : 'text-rose-400'}>{problem.difficulty}</span>
                              <span>•</span>
                              <span>LeetCode</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            {problem.userStatus === 'SOLVED' ? (
                              <span className="px-3 py-2 text-xs font-semibold rounded-lg border border-emerald-500/40 text-emerald-300 bg-emerald-500/10">Solved</span>
                            ) : (
                              <button onClick={() => void handleSync(problem.id)} disabled={syncing || remainingCooldown > 0} className="px-3 py-2 text-xs font-semibold rounded-lg border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10 transition-colors disabled:opacity-50">
                                {syncing && syncTargetId === problem.id ? 'Checking...' : 'Sync'}
                              </button>
                            )}
                            {problem.youtubeUrl && (
                              <a href={problem.youtubeUrl} target="_blank" rel="noreferrer" className="px-3 py-2 text-xs font-medium rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 hover:border-rose-400 transition-colors">YouTube Solution</a>
                            )}
                            <button onClick={() => handleSolve(problem)} className="px-3 py-2 text-xs font-semibold rounded-lg border border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/15 hover:border-indigo-400 transition-colors">Solve</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </details>
                  );
                })}
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  );
};
