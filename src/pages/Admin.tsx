import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { Problem, Platform, Difficulty } from '../types/client.js';
import { PlusCircle, Layers, Users, Play, Trash2, CheckCircle2, AlertCircle, RefreshCw, ExternalLink, Trophy } from 'lucide-react';
import { apiFetch } from '../utils/api.js';

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  links: Array<{
    platform: Platform;
    username: string;
    verified: boolean;
    lastSyncedAt?: string;
  }>;
  solvedCount: number;
}

export const Admin: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'add' | 'bulk' | 'problems' | 'users' | 'leaderboard'>('add');
  const [leaderboardEnabled, setLeaderboardEnabled] = useState(true);

  // Single Add form
  const [singleUrl, setSingleUrl] = useState('');
  const [fetchingPreview, setFetchingPreview] = useState(false);
  const [previewData, setPreviewData] = useState<{
    platform: Platform;
    externalId: string;
    title: string;
    url: string;
    difficulty: Difficulty;
    topics: string[];
  } | null>(null);

  // Bulk Add form
  const [bulkUrls, setBulkUrls] = useState('');
  const [processingBulk, setProcessingBulk] = useState(false);
  const [bulkReport, setBulkReport] = useState<{
    summary: { total: number; addedCount: number; duplicatesCount: number; failedCount: number };
    added: any[];
    duplicates: string[];
    failed: { url: string; reason: string }[];
  } | null>(null);

  // Problems list
  const [problems, setProblems] = useState<Problem[]>([]);
  const [loadingProblems, setLoadingProblems] = useState(false);
  const [problemSearch, setProblemSearch] = useState('');

  // Users list
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [runningSnapshot, setRunningSnapshot] = useState(false);

  // Status message
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (activeTab === 'problems') loadAllProblems();
    if (activeTab === 'users') loadAllUsers();
    if (activeTab === 'leaderboard') {
      apiFetch('/api/leaderboard/settings')
        .then(res => res.ok ? res.json() : null)
        .then(data => { if (data) setLeaderboardEnabled(data.enabled); })
        .catch(() => {});
    }
  }, [activeTab]);

  const loadAllProblems = async () => {
    setLoadingProblems(true);
    try {
      const res = await apiFetch('/api/practice/problems?limit=100');
      if (res.ok) {
        const data = await res.json();
        setProblems(data.problems);
      }
    } catch {
      // ignore
    } finally {
      setLoadingProblems(false);
    }
  };
    setLoadingProblems(true);
    try {oadAllUsers = async () => {
      const res = await apiFetch('/api/practice/problems?limit=100');
      if (res.ok) {
        const data = await res.json();/admin/users');
        setProblems(data.problems);
      } const data = await res.json();
    } catch {ers(data.users);
      // ignore
    } finally {
      setLoadingProblems(false);
    } finally {
  };  setLoadingUsers(false);
    }
  const loadAllUsers = async () => {
    setLoadingUsers(true);
    try {iew URL
      const res = await apiFetch('/api/admin/users');
      if (res.ok) {trim()) return;
        const data = await res.json();
        setUsers(data.users);
      }PreviewData(null);
    } catch {
      // ignore
    } finally { = await apiFetch('/api/admin/problems/preview', {
      setLoadingUsers(false);
    }   headers: { 'Content-Type': 'application/json' },
  };    body: JSON.stringify({ url: singleUrl.trim() })
      });
  // Preview URL = await res.json();
  const handlePreview = async () => {ta.error || 'Failed to fetch problem preview.');
    if (!singleUrl.trim()) return;
    setFetchingPreview(true);
    setMessage(null);nown) {
    setPreviewData(null);s Error;
      setMessage({ type: 'error', text: error.message });
    try {ally {
      const res = await apiFetch('/api/admin/problems/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: singleUrl.trim() })
      }); Single Problem
      const data = await res.json(); => {
      if (!res.ok) throw new Error(data.error || 'Failed to fetch problem preview.');
    setMessage(null);
      setPreviewData(data);
    } catch (err: unknown) {
      const error = err as Error;'/api/admin/problems', {
      setMessage({ type: 'error', text: error.message });
    } finally {: { 'Content-Type': 'application/json' },
      setFetchingPreview(false);viewData)
    } });
  };  const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save problem.');
  // Save Single Problem
  const handleSaveProblem = async () => { `Problem '${previewData.title}' added successfully!` });
    if (!previewData) return;
    setMessage(null););
    } catch (err: unknown) {
    try {st error = err as Error;
      const res = await apiFetch('/api/admin/problems', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(previewData)
      });ess Bulk
      const data = await res.json();=> {
      if (!res.ok) throw new Error(data.error || 'Failed to save problem.');
      .split('\n')
      setMessage({ type: 'success', text: `Problem '${previewData.title}' added successfully!` });
      setPreviewData(null);
      setSingleUrl('');
    } catch (err: unknown) {
      const error = err as Error; text: 'Please enter at least one URL.' });
      setMessage({ type: 'error', text: error.message });
    }
  };
    setProcessingBulk(true);
  // Process Bulkll);
  const handleBulkSubmit = async () => {
    const urls = bulkUrls
      .split('\n')
      .map(u => u.trim())piFetch('/api/admin/problems/bulk', {
      .filter(Boolean);
        headers: { 'Content-Type': 'application/json' },
    if (urls.length === 0) {({ urls })
      setMessage({ type: 'error', text: 'Please enter at least one URL.' });
      return;ata = await res.json();
    } if (!res.ok) throw new Error(data.error || 'Bulk processing failed.');

    setProcessingBulk(true);
    setMessage(null);
    setBulkReport(null);
        text: `Processed ${urls.length} URLs: ${data.summary.addedCount} added, ${data.summary.duplicatesCount} duplicates, ${data.summary.failedCount} failed.`
    try {
      const res = await apiFetch('/api/admin/problems/bulk', {
        method: 'POST',wn) {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls }): error.message });
      });ally {
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Bulk processing failed.');
  };
      setBulkReport(data);
      setMessage({ problem
        type: 'success',ve = async (id: string) => {
        text: `Processed ${urls.length} URLs: ${data.summary.addedCount} added, ${data.summary.duplicatesCount} duplicates, ${data.summary.failedCount} failed.`
      });st res = await apiFetch(`/api/admin/problems/${id}/toggle`, { method: 'PATCH' });
      setBulkUrls('');
    } catch (err: unknown) {prev.map(p => (p.id === id ? { ...p, active: !p.active } : p)));
      const error = err as Error;
      setMessage({ type: 'error', text: error.message });
    } finally {
      setProcessingBulk(false);
    }
  };
  // Delete problem
  // Toggle active problemm = async (id: string) => {
  const handleToggleActive = async (id: string) => {is problem?')) return;
    try {
      const res = await apiFetch(`/api/admin/problems/${id}/toggle`, { method: 'PATCH' });
      if (res.ok) {
        setProblems(prev => prev.map(p => (p.id === id ? { ...p, active: !p.active } : p)));
      } setMessage({ type: 'success', text: 'Problem deleted.' });
    } catch {
      // ignore
    } // ignore
  };}
  };
  // Delete problem
  const handleDeleteProblem = async (id: string) => {
    if (!confirm('Are you sure you want to delete this problem?')) return;
    try {nningSnapshot(true);
      const res = await apiFetch(`/api/admin/problems/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setProblems(prev => prev.filter(p => p.id !== id));, { method: 'POST' });
        setMessage({ type: 'success', text: 'Problem deleted.' });
      }f (!res.ok) throw new Error(data.error || 'Snapshot job failed.');
    } catch {age({ type: 'success', text: data.message });
      // ignoredAllUsers();
    } catch (err: unknown) {
  };  const error = err as Error;
      setMessage({ type: 'error', text: error.message });
  // Run Snapshots
  const handleRunSnapshots = async () => {
    setRunningSnapshot(true);
    setMessage(null);
    try {
      const res = await apiFetch('/api/admin/snapshots/run', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Snapshot job failed.');
      setMessage({ type: 'success', text: data.message });uto mb-2" />
      await loadAllUsers();-base font-bold text-slate-900">Administrator Access Required</h2>
    } catch (err: unknown) {late-500 mt-1">You must be logged in as an administrator to view this console.</p>
      const error = err as Error;
      setMessage({ type: 'error', text: error.message });
    } finally {
      setRunningSnapshot(false);
    }st filteredProblems = problems.filter(
  };p =>
      p.title.toLowerCase().includes(problemSearch.toLowerCase()) ||
  // Toggle leaderboard visibilityncludes(problemSearch.toLowerCase())
  const handleToggleLeaderboard = async () => {
    setMessage(null);
    const enabled = !leaderboardEnabled;
    try {className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      const res = await apiFetch('/api/admin/leaderboard', {
        method: 'PATCH',-4 border-b border-slate-200">
        headers: { 'Content-Type': 'application/json' }, tracking-tight">Admin Console</h1>
        body: JSON.stringify({ enabled })500 mt-1">
      }); Manage practice problem catalog, monitor registered users, and trigger snapshot jobs.
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update leaderboard setting.');
      setLeaderboardEnabled(enabled);
      setMessage({
        type: 'success',ex border-b border-slate-200 text-xs font-medium gap-6">
        text: enabled ? 'Leaderboard is now visible to users.' : 'Leaderboard is now hidden from users.'
      }); onClick={() => setActiveTab('add')}
    } catch (err: unknown) {lex items-center gap-1.5 transition-colors ${
      setMessage({ type: 'error', text: (err as Error).message });
    }         ? 'border-b-2 border-slate-900 text-slate-900 font-semibold'
  };          : 'text-slate-500 hover:text-slate-900'
          }`}
  if (user?.role !== 'ADMIN') {
    return (lusCircle className="w-4 h-4" />
      <div className="max-w-md mx-auto py-16 text-center text-xs">
        <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
        <h2 className="text-base font-bold text-slate-900">Administrator Access Required</h2>
        <p className="text-slate-500 mt-1">You must be logged in as an administrator to view this console.</p>
      </div>assName={`pb-3 flex items-center gap-1.5 transition-colors ${
    );      activeTab === 'bulk'
  }           ? 'border-b-2 border-slate-900 text-slate-900 font-semibold'
              : 'text-slate-500 hover:text-slate-900'
  const filteredProblems = problems.filter(
    p =>>
      p.title.toLowerCase().includes(problemSearch.toLowerCase()) ||
      p.externalId.toLowerCase().includes(problemSearch.toLowerCase())
  );    </button>
        <button
  return (onClick={() => setActiveTab('problems')}
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Title */}ab === 'problems'
      <div className="pb-4 border-b border-slate-200">e-900 font-semibold'
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Admin Console</h1>
        <p className="text-xs text-slate-500 mt-1">
          Manage practice problem catalog, monitor registered users, and trigger snapshot jobs.
        </p>pan>Problem Catalog ({problems.length})</span>
      </div>tton>
        <button
      {/* Tabs */}{() => setActiveTab('users')}
      <div className="flex border-b border-slate-200 text-xs font-medium gap-6">
        <buttoniveTab === 'users'
          onClick={() => setActiveTab('add')}text-slate-900 font-semibold'
          className={`pb-3 flex items-center gap-1.5 transition-colors ${
            activeTab === 'add'
              ? 'border-b-2 border-slate-900 text-slate-900 font-semibold'
              : 'text-slate-500 hover:text-slate-900'
          }`}an>Users & Snapshots</span>
        >/button>
          <PlusCircle className="w-4 h-4" />
          <span>Add by URL</span>
        </button>lert */}
        <button&& (
          onClick={() => setActiveTab('bulk')}
          className={`pb-3 flex items-center gap-1.5 transition-colors ${ustify-between gap-3 ${
            activeTab === 'bulk'cess'
              ? 'border-b-2 border-slate-900 text-slate-900 font-semibold'
              : 'text-slate-500 hover:text-slate-900'-800'
          }`}
        >
          <Layers className="w-4 h-4" />ter gap-2">
          <span>Bulk Import</span>cess' ? (
        </button>eckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
        <button (
          onClick={() => setActiveTab('problems')}-rose-600 shrink-0" />
          className={`pb-3 flex items-center gap-1.5 transition-colors ${
            activeTab === 'problems'an>
              ? 'border-b-2 border-slate-900 text-slate-900 font-semibold'
              : 'text-slate-500 hover:text-slate-900'assName="text-slate-400 hover:text-slate-600 font-bold">
          }`}
        > </button>
          <span>Problem Catalog ({problems.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`pb-3 flex items-center gap-1.5 transition-colors ${
            activeTab === 'users' bg-white p-6 rounded-xl border border-slate-200 space-y-5">
              ? 'border-b-2 border-slate-900 text-slate-900 font-semibold'
              : 'text-slate-500 hover:text-slate-900'-slate-900">Add Problem from URL</h3>
          }`}p className="text-xs text-slate-500 mt-0.5">
        >     Paste a LeetCode problem URL or Codeforces problem URL. The platform, slug, title, difficulty, and topics will be auto-detected.
          <Users className="w-4 h-4" />
          <span>Users & Snapshots</span>
        </button>
        <buttonclassName="flex gap-2">
          onClick={() => setActiveTab('leaderboard')}
          className={`pb-3 flex items-center gap-1.5 transition-colors ${
            activeTab === 'leaderboard'/leetcode.com/problems/climbing-stairs/ or https://codeforces.com/contest/1/problem/A"
              ? 'border-b-2 border-amber-500 text-amber-700 font-semibold'
              : 'text-slate-500 hover:text-amber-700'lue)}
          }`} className="flex-1 px-3.5 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 bg-slate-50"
        >   />
          <Trophy className="w-4 h-4" />
          <span>Leaderboard</span>ew}
        </button>abled={fetchingPreview || !singleUrl.trim()}
      </div>  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shadow-xs"
            >
      {/* Toast Alert */}eview ? 'Inspecting...' : 'Fetch Details'}
      {message && (n>
        <divdiv>
          className={`p-3.5 rounded-lg border text-xs flex items-center justify-between gap-3 ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'r-slate-200 space-y-3 pt-4">
              : 'bg-rose-50 border-rose-200 text-rose-800'ate-800">Review & Save Problem:</h4>
          }`}
        >     <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="flex items-center gap-2">
            {message.type === 'success' ? (ate-500 font-medium">Platform</label>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />wData.platform}</p>
            ) : (/div>
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}    <label className="text-slate-500 font-medium">External ID</label>
            <span>{message.text}</span>no text-slate-800 mt-0.5">{previewData.externalId}</p>
          </div></div>
          <button onClick={() => setMessage(null)} className="text-slate-400 hover:text-slate-600 font-bold">
            ✕
          </button>
        </div>  <label className="text-xs text-slate-500 font-medium">Title</label>
      )}        <input
                  type="text"
      {/* TAB 1: Add by URL */}wData.title}
      {activeTab === 'add' && (> setPreviewData({ ...previewData, title: e.target.value })}
        <div className="max-w-2xl bg-white p-6 rounded-xl border border-slate-200 space-y-5">bg-white"
          <div> />
            <h3 className="text-sm font-semibold text-slate-900">Add Problem from URL</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Paste a LeetCode problem URL or Codeforces problem URL. The platform, slug, title, difficulty, and topics will be auto-detected.
            </p><div>
          </div>  <label className="text-slate-500 font-medium">Difficulty</label>
                  <select
          <div className="flex gap-2">.difficulty}
            <input  onChange={e =>
              type="text"PreviewData({
              placeholder="e.g. https://leetcode.com/problems/climbing-stairs/ or https://codeforces.com/contest/1/problem/A"
              value={singleUrl}lty: e.target.value as Difficulty
              onChange={e => setSingleUrl(e.target.value)}
              className="flex-1 px-3.5 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 bg-slate-50"
            />      className="w-full mt-1 px-3 py-1.5 text-xs border border-slate-200 rounded bg-white"
            <button
              onClick={handlePreview}sy">Easy</option>
              disabled={fetchingPreview || !singleUrl.trim()}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shadow-xs"
            >     </select>
              {fetchingPreview ? 'Inspecting...' : 'Fetch Details'}
            </button>
          </div>  <label className="text-slate-500 font-medium">Topics (comma separated)</label>
                  <input
          {previewData && (ext"
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-3 pt-4">
              <h4 className="text-xs font-semibold text-slate-800">Review & Save Problem:</h4>
                      setPreviewData({
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>   topics: e.target.value
                  <label className="text-slate-500 font-medium">Platform</label>
                  <p className="font-semibold text-slate-900 mt-0.5">{previewData.platform}</p>
                </div>    .filter(Boolean)
                <div> })
                  <label className="text-slate-500 font-medium">External ID</label>
                  <p className="font-mono text-slate-800 mt-0.5">{previewData.externalId}</p>d bg-white"
                </div>
              </div>v>
              </div>
              <div>
                <label className="text-xs text-slate-500 font-medium">Title</label>
                <inputn
                  type="text" => setPreviewData(null)}
                  value={previewData.title}xt-xs text-slate-600 hover:bg-slate-200 rounded"
                  onChange={e => setPreviewData({ ...previewData, title: e.target.value })}
                  className="w-full mt-1 px-3 py-1.5 text-xs border border-slate-200 rounded bg-white"
                />button>
              </div>ton
                  onClick={handleSaveProblem}
              <div className="grid grid-cols-2 gap-3 text-xs"> text-white bg-emerald-600 hover:bg-emerald-700 rounded shadow-xs"
                <div>
                  <label className="text-slate-500 font-medium">Difficulty</label>
                  <select
                    value={previewData.difficulty}
                    onChange={e =>
                      setPreviewData({
                        ...previewData,
                        difficulty: e.target.value as Difficulty
                      })
                    } Import */}
                    className="w-full mt-1 px-3 py-1.5 text-xs border border-slate-200 rounded bg-white"
                  >ame="max-w-3xl bg-white p-6 rounded-xl border border-slate-200 space-y-4">
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>e-900">Bulk Import Problems</h3>
                    <option value="Hard">Hard</option>5">
                  </select>blem URL per line. CodeTrack will parse each URL, check for duplicates, and auto-fetch metadata.
                </div>
                <div>
                  <label className="text-slate-500 font-medium">Topics (comma separated)</label>
                  <input
                    type="text"
                    value={previewData.topics.join(', ')}ubsets/
                    onChange={e =>-search/
                      setPreviewData({lem/1352/A
                        ...previewData,em/580/A`}
                        topics: e.target.value
                          .split(',')s(e.target.value)}
                          .map(t => t.trim())t-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 bg-slate-50"
                          .filter(Boolean)
                      })
                    }ame="flex justify-end">
                    className="w-full mt-1 px-3 py-1.5 text-xs border border-slate-200 rounded bg-white"
                  />k={handleBulkSubmit}
                </div>={processingBulk || !bulkUrls.trim()}
              </div>ame="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shadow-xs"
            >
              <div className="flex justify-end gap-2 pt-2">cess Batch Import'}
                <button
                  onClick={() => setPreviewData(null)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-200 rounded"
                >port && (
                  Cancelme="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-2 text-xs">
                </button>me="font-semibold text-slate-800">Batch Report:</h4>
                <buttonsName="grid grid-cols-3 gap-2 py-2 border-y border-slate-200 font-mono">
                  onClick={handleSaveProblem}-700">Added: {bulkReport.summary.addedCount}</span>
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded shadow-xs"
                >span className="text-rose-700">Failed: {bulkReport.summary.failedCount}</span>
                  Confirm & Add Problem
                </button>.failed.length > 0 && (
              </div> className="space-y-1 text-rose-700">
            </div><p className="font-medium">Failed URLs:</p>
          )}      {bulkReport.failed.map((f, i) => (
        </div>      <div key={i} className="text-[11px] font-mono">
      )}              {f.url} — {f.reason}
                    </div>
      {/* TAB 2: Bulk Import */}
      {activeTab === 'bulk' && (
        <div className="max-w-3xl bg-white p-6 rounded-xl border border-slate-200 space-y-4">
          <div>iv>
            <h3 className="text-sm font-semibold text-slate-900">Bulk Import Problems</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter one problem URL per line. CodeTrack will parse each URL, check for duplicates, and auto-fetch metadata.
            </p>
          </div> Problem Management */}
      {activeTab === 'problems' && (
          <textareaame="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs space-y-3 p-4">
            rows={8}Name="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
            placeholder={`https://leetcode.com/problems/subsets/
https://leetcode.com/problems/word-search/
https://codeforces.com/problemset/problem/1352/Ale or identifier..."
https://codeforces.com/problemset/problem/580/A`}
            value={bulkUrls} setProblemSearch(e.target.value)}
            onChange={e => setBulkUrls(e.target.value)}der-slate-200 rounded-md w-72 bg-slate-50"
            className="w-full p-3 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 bg-slate-50"
          /><span className="text-xs text-slate-500 font-mono">
              Showing {filteredProblems.length} of {problems.length}
          <div className="flex justify-end">
            <button
              onClick={handleBulkSubmit}
              disabled={processingBulk || !bulkUrls.trim()}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shadow-xs"
            > <thead className="bg-slate-50 border-y border-slate-200 text-slate-600 font-medium">
              {processingBulk ? 'Importing Batch...' : 'Process Batch Import'}
            </button> className="py-2.5 px-3">Title</th>
          </div>  <th className="py-2.5 px-3">Platform</th>
                  <th className="py-2.5 px-3">Difficulty</th>
          {bulkReport && (sName="py-2.5 px-3">Status</th>
            <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-2 text-xs">
              <h4 className="font-semibold text-slate-800">Batch Report:</h4>
              <div className="grid grid-cols-3 gap-2 py-2 border-y border-slate-200 font-mono">
                <span className="text-emerald-700">Added: {bulkReport.summary.addedCount}</span>
                <span className="text-amber-700">Duplicates: {bulkReport.summary.duplicatesCount}</span>
                <span className="text-rose-700">Failed: {bulkReport.summary.failedCount}</span>
              </div><td className="py-2.5 px-3">
              {bulkReport.failed.length > 0 && (
                <div className="space-y-1 text-rose-700">
                  <p className="font-medium">Failed URLs:</p>
                  {bulkReport.failed.map((f, i) => (
                    <div key={i} className="text-[11px] font-mono">:underline flex items-center gap-1"
                      {f.url} — {f.reason}
                    </div>.title}
                  ))}   <ExternalLink className="w-3 h-3 text-slate-400" />
                </div></a>
              )}      <span className="text-[11px] text-slate-400 font-mono">{p.externalId}</span>
            </div>  </td>
          )}        <td className="py-2.5 px-3 font-mono text-[11px]">{p.platform}</td>
        </div>      <td className="py-2.5 px-3">{p.difficulty}</td>
      )}            <td className="py-2.5 px-3">
                      <button
      {/* TAB 3: Problem Management */}handleToggleActive(p.id)}
      {activeTab === 'problems' && (px-2 py-0.5 rounded text-[11px] font-medium ${
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs space-y-3 p-4">
          <div className="flex items-center justify-between gap-4">
            <input    >
              type="text"p.active ? 'Active' : 'Inactive'}
              placeholder="Search catalog by title or identifier..."
              value={problemSearch}
              onChange={e => setProblemSearch(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-md w-72 bg-slate-50"
            />          onClick={() => handleDeleteProblem(p.id)}
            <span className="text-xs text-slate-500 font-mono">e-800 p-1"
              Showing {filteredProblems.length} of {problems.length}
            </span>   >
          </div>        <Trash2 className="w-4 h-4" />
                      </button>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-y border-slate-200 text-slate-600 font-medium">
                <tr>y>
                  <th className="py-2.5 px-3">Title</th>
                  <th className="py-2.5 px-3">Platform</th>
                  <th className="py-2.5 px-3">Difficulty</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>s & Snapshots */}
              </thead>users' && (
              <tbody className="divide-y divide-slate-100">late-200 p-6 space-y-6 shadow-xs">
                {filteredProblems.map(p => (lex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3">ld text-slate-900">Registered Users</h3>
                      <ame="text-xs text-slate-500 mt-0.5">
                        href={p.url}hashed and cannot be viewed.
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-slate-900 hover:underline flex items-center gap-1"
                      >handleRunSnapshots}
                        {p.title}apshot}
                        <ExternalLink className="w-3 h-3 text-slate-400" />e-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-2 shadow-xs whitespace-nowrap"
                      </a>
                      <span className="text-[11px] text-slate-400 font-mono">{p.externalId}</span>
                    </td>ingSnapshot ? 'Running Snapshot Job...' : 'Trigger Snapshots Now'}</span>
                    <td className="py-2.5 px-3 font-mono text-[11px]">{p.platform}</td>
                    <td className="py-2.5 px-3">{p.difficulty}</td>
                    <td className="py-2.5 px-3">
                      <buttonrflow-x-auto">
                        onClick={() => handleToggleActive(p.id)}
                        className={`px-2 py-0.5 rounded text-[11px] font-medium ${00 font-medium">
                          p.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}Name="py-2.5 px-3">User</th>
                      >lassName="py-2.5 px-3">Role</th>
                        {p.active ? 'Active' : 'Inactive'}orms</th>
                      </button>="py-2.5 px-3">Practice Solved</th>
                    </td>ssName="py-2.5 px-3">Joined</th>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => handleDeleteProblem(p.id)}
                        className="text-rose-600 hover:text-rose-800 p-1"
                        title="Delete problem"ver:bg-slate-50/70">
                      > className="py-2.5 px-3">
                        <Trash2 className="w-4 h-4" />xt-slate-900">{u.name}</div>
                      </button>sName="text-slate-400 font-mono text-[11px]">{u.email}</div>
                    </td>
                  </tr> className="py-2.5 px-3 font-mono">
                ))}   <span
              </tbody>  className={`px-2 py-0.5 rounded text-[11px] ${
            </table>      u.role === 'ADMIN' ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-600'
          </div>        }`}
        </div>        >
      )}                {u.role}
                      </span>
      {/* TAB 4: Users & Snapshots */}
      {activeTab === 'users' && (="py-2.5 px-3">
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>     ) : (
              <h3 className="text-sm font-semibold text-slate-900">Registered Users</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Passwords are fully hashed and cannot be viewed.t-[11px] font-mono">
              </p>            <strong>{l.platform}:</strong> {l.username}{' '}
            </div>            {l.verified ? (
            <button             <span className="text-emerald-600 font-semibold">(Verified)</span>
              onClick={handleRunSnapshots}
              disabled={runningSnapshot}assName="text-amber-600">(Unverified)</span>
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-2 shadow-xs whitespace-nowrap"
            >               </div>
              <Play className={`w-3.5 h-3.5 ${runningSnapshot ? 'animate-spin' : ''}`} />
              <span>{runningSnapshot ? 'Running Snapshot Job...' : 'Trigger Snapshots Now'}</span>
            </button> )}
          </div>    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-y border-slate-200 text-slate-600 font-medium">
                <tr>  {new Date(u.createdAt).toLocaleDateString()}
                  <th className="py-2.5 px-3">User</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Linked Platforms</th>
                  <th className="py-2.5 px-3">Practice Solved</th>
                  <th className="py-2.5 px-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">{u.name}</div>                      <div className="text-slate-400 font-mono text-[11px]">{u.email}</div>                    </td>                    <td className="py-2.5 px-3 font-mono">                      <span                        className={`px-2 py-0.5 rounded text-[11px] ${                          u.role === 'ADMIN' ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-600'                        }`}                      >                        {u.role}                      </span>                    </td>                    <td className="py-2.5 px-3">                      {u.links.length === 0 ? (                        <span className="text-slate-400">None</span>                      ) : (                        <div className="space-y-0.5">                          {u.links.map(l => (                            <div key={l.platform} className="text-[11px] font-mono">                              <strong>{l.platform}:</strong> {l.username}{' '}                              {l.verified ? (                                <span className="text-emerald-600 font-semibold">(Verified)</span>                              ) : (                                <span className="text-amber-600">(Unverified)</span>                              )}                            </div>                          ))}                        </div>                      )}                    </td>                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">                      {u.solvedCount}                    </td>                    <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">                      {new Date(u.createdAt).toLocaleDateString()}                    </td>                  </tr>                ))}              </tbody>            </table>          </div>        </div>      )}      {/* TAB 5: Leaderboard */}      {activeTab === 'leaderboard' && (        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6 shadow-xs">          <div>            <h3 className="text-sm font-semibold text-slate-900">Leaderboard Settings</h3>            <p className="text-xs text-slate-500 mt-0.5">              Manage the global leaderboard settings and view the current top performers.            </p>          </div>          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">            <div className="flex-1 min-w-[200px]">              <label className="block text-xs font-medium text-slate-700 mb-1">Enable Leaderboard</label>              <button                onClick={() => setLeaderboardEnabled(prev => !prev)}                className={`w-full px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-2 ${                  leaderboardEnabled                    ? 'bg-emerald-600 text-white shadow-md'                    : 'bg-slate-100 text-slate-700'                }`}              >                {leaderboardEnabled ? (                  <>                    <CheckCircle2 className="w-4 h-4" />                    Enabled                  </>                ) : (                  <>                    <PlusCircle className="w-4 h-4" />                    Enable Leaderboard                  </>                )}              </button>            </div>          </div>          <div>            <h4 className="text-sm font-semibold text-slate-900 mb-2">Top Performers</h4>            <div className="space-y-2">              {users                .filter(u => u.solvedCount > 0)                .sort((a, b) => b.solvedCount - a.solvedCount)                .slice(0, 10)                .map(u => (                  <div key={u.id} className="flex items-center justify-between text-xs py-2 px-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors">                    <div className="flex items-center gap-2">                      <span className="font-semibold text-slate-900">{u.name}</span>                      <span className="text-slate-500 font-mono">{u.email}</span>                    </div>                    <div className="flex items-center gap-1">                      <span className="text-emerald-600 font-bold">{u.solvedCount}</span>                      <span className="text-slate-400">problems solved</span>                    </div>                  </div>                ))}            </div>          </div>        </div>      )}    </div>  );};