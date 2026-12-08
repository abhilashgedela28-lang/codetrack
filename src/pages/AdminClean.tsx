import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { apiFetch } from '../utils/api.js';
import { AlertCircle, CheckCircle2, ExternalLink, Eye, Layers, Pencil, PlusCircle, RefreshCw, Trash2, Trophy, Users, Video } from 'lucide-react';
import { Problem } from '../types/client.js';
import { Dashboard } from './Dashboard.js';

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  solvedCount: number;
  links: Array<{ platform: string; username: string; verified: boolean }>;
}

const CATEGORY_SUBTOPICS: Record<string, string[]> = {
  Arrays: ['Prefix Sum', 'Sliding Window', 'Two Pointers', 'Sorting', 'Kadane\'s Algorithm', 'Matrix', 'Binary Search'],
  Strings: ['String Matching', 'Palindromes', 'Sliding Window', 'Trie', 'Regular Expressions'],
  'Linked List': ['Singly Linked List', 'Doubly Linked List', 'Fast & Slow Pointers', 'Cycle Detection', 'Reversal', 'Merge'],
  Stack: ['Monotonic Stack', 'Expression Evaluation', 'Parentheses', 'Next Greater Element'],
  Queue: ['Simple Queue', 'Deque', 'Priority Queue', 'BFS Queue'],
  Trees: ['Binary Tree', 'Binary Search Tree', 'Traversal', 'Lowest Common Ancestor', 'Height & Depth', 'AVL / Balanced Trees'],
  Graphs: ['Breadth-First Search', 'Depth-First Search', 'Shortest Path', 'Minimum Spanning Tree', 'Topological Sort', 'Disjoint Set'],
  'Dynamic Programming': ['1D DP', '2D DP', 'LIS', 'Knapsack', 'Interval DP', 'Bitmask DP', 'Memoization'],
  Greedy: ['Activity Selection', 'Intervals', 'Huffman Coding', 'Proof-based Greedy'],
  'Binary Search': ['Search in Sorted Array', 'Search in Rotated Array', 'Binary Search on Answer', 'Lower / Upper Bound'],
  Backtracking: ['Subsets', 'Permutations', 'Combinations', 'N-Queens', 'Grid Backtracking'],
  'Two Pointers': ['Opposite Ends', 'Same Direction', 'Partitioning', 'Triplets'],
  Heaps: ['Min Heap', 'Max Heap', 'Heap Sort', 'K Largest / Smallest'],
  'Hashing': ['Hash Map', 'Hash Set', 'Frequency Counting', 'Collision Handling'],
};

export const AdminClean: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'add' | 'bulk' | 'courses' | 'problems' | 'users' | 'leaderboard'>('add');
  const [singleUrl, setSingleUrl] = useState('');
  const [preview, setPreview] = useState<any>(null);
  const [bulkUrls, setBulkUrls] = useState('');
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [leaderboardEnabled, setLeaderboardEnabled] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [problemTitle, setProblemTitle] = useState('');
  const [problemUrl, setProblemUrl] = useState('');
  const [problemCategory, setProblemCategory] = useState('Arrays');
  const [problemSubtopic, setProblemSubtopic] = useState('');
  const [problemDifficulty, setProblemDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Easy');
  const [solutionUrl, setSolutionUrl] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDescription, setCourseDescription] = useState('');
  const [courseVideoTitle, setCourseVideoTitle] = useState('');
  const [courseVideoUrl, setCourseVideoUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [courseSections, setCourseSections] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);

  const loadUsers = async () => {
    const res = await apiFetch('/api/admin/users');
    if (res.ok) setUsers((await res.json()).users || []);
  };

  const loadProblems = async () => {
    const res = await apiFetch('/api/practice/problems?limit=100');
    if (res.ok) setProblems((await res.json()).problems || []);
  };

  const loadLeaderboardSetting = async () => {
    const res = await apiFetch('/api/leaderboard/settings');
    if (res.ok) setLeaderboardEnabled((await res.json()).enabled);
  };

  const loadCourses = async () => {
    const res = await apiFetch('/api/course/sections');
    if (res.ok) setCourseSections((await res.json()).sections || []);
  };

  useEffect(() => {
    if (activeTab === 'problems') loadProblems();
    if (activeTab === 'users') loadUsers();
    if (activeTab === 'leaderboard') {
      loadUsers();
      loadLeaderboardSetting();
    }
    if (activeTab === 'courses') void loadCourses();
  }, [activeTab]);

  if (user?.role !== 'ADMIN') {
    return (
      <div className="max-w-md mx-auto py-16 text-center text-xs">
        <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
        <h2 className="text-base font-bold text-slate-900">Administrator Access Required</h2>
      </div>
    );
  }

  const fetchPreview = async () => {
    if (!singleUrl.trim()) return;
    setLoading(true);
    setMessage(null);
    try {
      const res = await apiFetch('/api/admin/problems/preview', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: singleUrl.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to preview problem');
      setPreview(data);
    } catch (err) {
      setMessage({ type: 'error', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };

  const saveProblem = async () => {
    if (!problemTitle.trim() || !problemUrl.trim() || !problemCategory.trim()) {
      setMessage({ type: 'error', text: 'Title, question URL, and category are required.' });
      return;
    }
    if (!problemUrl.includes('leetcode.com/problems/')) {
      setMessage({ type: 'error', text: 'Please enter a valid LeetCode problem URL.' });
      return;
    }
    const match = problemUrl.match(/\/problems\/([^/?#]+)/);
    const externalId = match ? match[1] : `problem_${Date.now()}`;
    const platform: 'LEETCODE' = 'LEETCODE';
    const topics = Array.from(new Set([problemCategory.trim(), problemSubtopic.trim()].filter(Boolean)));
    setLoading(true);
    try {
      const res = await apiFetch('/api/admin/problems', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform,
          externalId,
          title: problemTitle,
          url: problemUrl,
          difficulty: problemDifficulty,
          topics,
          category: problemCategory.trim(),
          youtubeUrl: solutionUrl,
          active: true,
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save problem');
      setMessage({ type: 'success', text: `Problem '${problemTitle}' added successfully.` });
      setProblemTitle(''); setProblemUrl(''); setSolutionUrl(''); setProblemCategory('Arrays'); setProblemSubtopic('');
    } catch (err) {
      setMessage({ type: 'error', text: (err as Error).message });
    } finally { setLoading(false); }
  };

  const bulkImport = async () => {
    const urls = bulkUrls.split('\n').map(value => value.trim()).filter(Boolean);
    if (!urls.length) return;
    setLoading(true);
    try {
      const res = await apiFetch('/api/admin/problems/bulk', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ urls })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Bulk import failed');
      setMessage({ type: 'success', text: `Added ${data.summary.addedCount}, duplicated ${data.summary.duplicatesCount}, failed ${data.summary.failedCount}.` });
      setBulkUrls('');
    } catch (err) {
      setMessage({ type: 'error', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };

  const toggleLeaderboard = async () => {
    const enabled = !leaderboardEnabled;
    const res = await apiFetch('/api/admin/leaderboard', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled })
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage({ type: 'error', text: data.error || 'Failed to update leaderboard.' });
      return;
    }
    setLeaderboardEnabled(enabled);
    setMessage({ type: 'success', text: enabled ? 'Leaderboard is visible to users.' : 'Leaderboard is hidden from users.' });
  };

  const runSnapshots = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/admin/snapshots/run', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Snapshot failed');
      setMessage({ type: 'success', text: data.message });
      await loadUsers();
    } catch (err) {
      setMessage({ type: 'error', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };

  const toggleProblem = async (problem: Problem) => {
    const res = await apiFetch(`/api/admin/problems/${problem.id}/toggle`, { method: 'PATCH' });
    if (res.ok) await loadProblems();
  };

  const deleteProblem = async (problem: Problem) => {
    if (!window.confirm(`Delete ${problem.title}?`)) return;
    const res = await apiFetch(`/api/admin/problems/${problem.id}`, { method: 'DELETE' });
    if (res.ok) {
      setMessage({ type: 'success', text: 'Problem deleted.' });
      await loadProblems();
    }
  };

  const editProblem = async (problem: Problem) => {
    const title = window.prompt('Problem title', problem.title)?.trim();
    if (!title) return;
    const category = window.prompt('Concept category', problem.category || problem.topics[0] || 'General')?.trim() || 'General';
    const currentSubtopic = problem.topics?.find(topic => topic !== category) || '';
    const subtopic = window.prompt('Subtopic / section (optional)', currentSubtopic)?.trim() || '';
    const difficulty = window.prompt('Difficulty (Easy, Medium, Hard)', problem.difficulty)?.trim();
    if (!difficulty || !['Easy', 'Medium', 'Hard'].includes(difficulty)) {
      setMessage({ type: 'error', text: 'Difficulty must be Easy, Medium, or Hard.' });
      return;
    }
    const youtubeUrl = window.prompt('YouTube solution link', problem.youtubeUrl || '')?.trim() || '';
    const topics = Array.from(new Set([category, subtopic].filter(Boolean)));
    const res = await apiFetch(`/api/admin/problems/${problem.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, difficulty, topics, category, youtubeUrl, active: problem.active, url: problem.url }),
    });
    const data = await res.json();
    if (!res.ok) { setMessage({ type: 'error', text: data.error || 'Failed to update problem.' }); return; }
    setMessage({ type: 'success', text: 'Problem updated.' });
    await loadProblems();
  };

  const saveCourse = async () => {
    if (!courseTitle.trim()) return;
    setLoading(true);
    try {
      const chapters = courseVideoTitle.trim() && courseVideoUrl.trim()
        ? [{ id: `chapter_${Date.now()}`, title: courseVideoTitle.trim(), type: 'TEXT', content: '', youtubeUrl: courseVideoUrl.trim(), problemUrl: '' }]
        : [];
      const section = { id: `section_${Date.now()}`, title: courseTitle.trim(), description: courseDescription.trim(), type: 'TEXT', chapters };
      const res = await apiFetch('/api/course/sections', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(section) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create course');
      setCourseTitle(''); setCourseDescription(''); setCourseVideoTitle(''); setCourseVideoUrl('');
      setMessage({ type: 'success', text: 'Concept course created.' });
      await loadCourses();
    } catch (err) { setMessage({ type: 'error', text: (err as Error).message }); } finally { setLoading(false); }
  };

  const addCourseVideo = async (section: any) => {
    if (!videoTitle.trim() || !videoUrl.trim()) return;
    setLoading(true);
    try {
      const updated = { ...section, chapters: [...(section.chapters || []), { id: `chapter_${Date.now()}`, title: videoTitle.trim(), type: 'TEXT', content: '', youtubeUrl: videoUrl.trim(), problemUrl: '' }] };
      const res = await apiFetch('/api/course/sections', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updated) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add video');
      setVideoTitle(''); setVideoUrl('');
      setMessage({ type: 'success', text: 'YouTube lesson added.' });
      await loadCourses();
    } catch (err) { setMessage({ type: 'error', text: (err as Error).message }); } finally { setLoading(false); }
  };

  const deleteCourse = async (id: string) => {
    if (!window.confirm('Delete this concept course?')) return;
    const res = await apiFetch(`/api/course/sections/${id}`, { method: 'DELETE' });
    if (res.ok) { setMessage({ type: 'success', text: 'Concept course deleted.' }); await loadCourses(); }
  };

  const deleteCourseVideo = async (section: any, chapterId: string) => {
    if (!window.confirm('Delete this concept lesson?')) return;
    setLoading(true);
    try {
      const updated = { ...section, chapters: (section.chapters || []).filter((chapter: any) => chapter.id !== chapterId) };
      const res = await apiFetch('/api/course/sections', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updated) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete lesson');
      setMessage({ type: 'success', text: 'Concept lesson deleted.' });
      await loadCourses();
    } catch (err) { setMessage({ type: 'error', text: (err as Error).message }); } finally { setLoading(false); }
  };

  const deleteUser = async (item: AdminUser) => {
    if (item.role === 'ADMIN') {
      setMessage({ type: 'error', text: 'Administrator accounts cannot be removed.' });
      return;
    }
    if (!window.confirm(`Remove ${item.name} and all of their account data?`)) return;
    try {
      const res = await apiFetch(`/api/admin/users/${item.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to remove user');
      setMessage({ type: 'success', text: 'User removed successfully.' });
      await loadUsers();
    } catch (err) {
      setMessage({ type: 'error', text: (err as Error).message });
    }
  };

  const editUser = async (item: AdminUser) => {
    const name = window.prompt('User name', item.name)?.trim();
    if (!name) return;
    const email = window.prompt('Email address', item.email)?.trim();
    if (!email) return;
    const roleInput = window.prompt('Role (USER or ADMIN)', item.role)?.trim().toUpperCase();
    if (roleInput !== 'USER' && roleInput !== 'ADMIN') {
      setMessage({ type: 'error', text: 'Role must be USER or ADMIN.' });
      return;
    }
    const password = window.prompt('New password (leave blank to keep current password)', '')?.trim() || '';

    try {
      setLoading(true);
      const res = await apiFetch(`/api/admin/users/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, role: roleInput, password: password || undefined })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update user');
      setMessage({ type: 'success', text: 'User details updated successfully.' });
      await loadUsers();
    } catch (err) {
      setMessage({ type: 'error', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'add' as const, label: 'Add Problem', icon: PlusCircle },
    { id: 'bulk' as const, label: 'Bulk Import', icon: Layers },
    { id: 'users' as const, label: 'Users', icon: Users },
    { id: 'leaderboard' as const, label: 'Leaderboard', icon: Trophy },
    { id: 'problems' as const, label: 'Problem Catalog', icon: Layers },
    { id: 'courses' as const, label: 'Concept Courses', icon: Video },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-2xl font-bold text-slate-900">Admin Console</h1>
        <p className="text-xs text-slate-500 mt-1">Manage problems, users, snapshots, and leaderboard visibility.</p>
      </div>

      {message && (
        <div className={`rounded-lg border px-4 py-3 text-xs flex items-center gap-2 ${message.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
          {message.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {message.text}
        </div>
      )}

      <div className="flex gap-6 border-b border-slate-200 text-xs font-medium overflow-x-auto">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`pb-3 flex items-center gap-1.5 whitespace-nowrap ${activeTab === tab.id ? 'border-b-2 border-slate-900 text-slate-900' : 'text-slate-500 hover:text-slate-900'}`}>
            <tab.icon className="w-4 h-4" /> {tab.label}
          </button>
        ))}
      </div>

      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 p-3 sm:p-6 overflow-y-auto">
          <div className="max-w-7xl mx-auto min-h-full bg-slate-50 rounded-2xl shadow-2xl relative">
            <button onClick={() => setSelectedUser(null)} className="absolute right-4 top-4 z-10 px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 shadow">Close Dashboard</button>
            <Dashboard onNavigate={() => {}} targetUserId={selectedUser.id} />
          </div>
        </div>
      )}

      {activeTab === 'add' && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
          <h2 className="font-semibold text-slate-900">Add Practice Question</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <input value={problemTitle} onChange={e => setProblemTitle(e.target.value)} placeholder="Question title" className="px-3.5 py-2 text-xs border border-slate-200 rounded-lg" />
            <input value={problemUrl} onChange={e => setProblemUrl(e.target.value)} placeholder="Question URL (LeetCode)" className="px-3.5 py-2 text-xs border border-slate-200 rounded-lg" />
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Category</label>
              <input
                list="problem-categories"
                value={problemCategory}
                onChange={e => {
                  setProblemCategory(e.target.value);
                  setProblemSubtopic('');
                }}
                placeholder="Type or choose a category"
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <datalist id="problem-categories">
                {Object.keys(CATEGORY_SUBTOPICS).map(category => <option key={category} value={category} />)}
              </datalist>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Subtopic / Section</label>
              {CATEGORY_SUBTOPICS[problemCategory]?.length ? (
                <select
                  value={problemSubtopic}
                  onChange={e => setProblemSubtopic(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg"
                >
                  <option value="">Select a subtopic (optional)</option>
                  {CATEGORY_SUBTOPICS[problemCategory].map(subtopic => <option key={subtopic}>{subtopic}</option>)}
                </select>
              ) : (
                <input
                  value={problemSubtopic}
                  onChange={e => setProblemSubtopic(e.target.value)}
                  placeholder="Type a subtopic / section"
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg"
                />
              )}
            </div>
            <select value={problemDifficulty} onChange={e => setProblemDifficulty(e.target.value as 'Easy'|'Medium'|'Hard')} className="px-3.5 py-2 text-xs border border-slate-200 rounded-lg">
              <option>Easy</option><option>Medium</option><option>Hard</option>
            </select>
            <input value={solutionUrl} onChange={e => setSolutionUrl(e.target.value)} placeholder="YouTube solution link" className="px-3.5 py-2 text-xs border border-slate-200 rounded-lg" />
          </div>
          <button onClick={saveProblem} disabled={loading} className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg">{loading ? 'Saving...' : 'Add Question'}</button>
        </div>
      )}

      {activeTab === 'bulk' && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
          <h2 className="font-semibold text-slate-900">Bulk Import</h2>
          <textarea value={bulkUrls} onChange={event => setBulkUrls(event.target.value)} rows={8} placeholder={'Paste one problem URL per line'} className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg" />
          <button onClick={bulkImport} disabled={loading} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold">Process URLs</button>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Users & Snapshots</h2>
            <button onClick={runSnapshots} disabled={loading} className="px-3 py-2 text-xs border rounded-lg flex items-center gap-1"><RefreshCw className="w-3.5 h-3.5" /> Run Snapshots</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-y border-slate-200 bg-slate-50"><tr><th className="p-3">User</th><th>Role</th><th>Practice Solved</th><th>Joined</th><th className="text-right p-3">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {users.map(item => (
                  <tr key={item.id}>
                    <td className="p-3"><b>{item.name}</b><div className="text-slate-400">{item.email}</div></td>
                    <td>{item.role}</td>
                    <td className="font-bold">{item.solvedCount}</td>
                    <td>{new Date(item.createdAt).toLocaleDateString()}</td>
                    <td className="p-3"><div className="flex justify-end gap-1">
                      {item.role !== 'ADMIN' && <button onClick={() => setSelectedUser(item)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg" title="View dashboard"><Eye className="w-4 h-4" /></button>}
                      <button onClick={() => editUser(item)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg" title="Edit user details"><Pencil className="w-4 h-4" /></button>
                      {item.role !== 'ADMIN' && <button onClick={() => deleteUser(item)} className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg" title="Remove user"><Trash2 className="w-4 h-4" /></button>}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'problems' && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <div><h2 className="font-semibold text-slate-900">Problem Catalog</h2><p className="text-xs text-slate-500 mt-1">Only problems here count in rankings and practice.</p></div>
            <button onClick={loadProblems} className="px-3 py-2 text-xs border rounded-lg flex items-center gap-1"><RefreshCw className="w-3.5 h-3.5" /> Refresh</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-y border-slate-200 bg-slate-50"><tr><th className="p-3">Problem</th><th>Platform</th><th>Difficulty</th><th>Status</th><th className="text-right p-3">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {problems.map(problem => (
                  <tr key={problem.id} className="hover:bg-slate-50/70">
                    <td className="p-3"><b className="text-slate-900">{problem.title}</b><a href={problem.url} target="_blank" rel="noreferrer" className="block text-indigo-600 mt-1">Open problem</a></td>
                    <td>{problem.platform}</td>
                    <td>{problem.difficulty}</td>
                    <td><span className={`px-2 py-1 rounded-full ${problem.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{problem.active ? 'Active' : 'Hidden'}</span></td>
                    <td className="p-3"><div className="flex justify-end gap-1"><button onClick={() => editProblem(problem)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg" title="Edit"><Pencil className="w-4 h-4" /></button><button onClick={() => toggleProblem(problem)} className="px-2 py-1.5 border rounded-lg">{problem.active ? 'Hide' : 'Enable'}</button><button onClick={() => deleteProblem(problem)} className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg" title="Delete"><Trash2 className="w-4 h-4" /></button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'leaderboard' && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-6">
          <div>
            <h2 className="font-semibold text-slate-900">Leaderboard Visibility</h2>
            <p className="text-xs text-slate-500 mt-1">Control whether users can view rankings.</p>
          </div>
          <button onClick={toggleLeaderboard} className={`px-4 py-2 text-xs font-semibold rounded-lg ${leaderboardEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
            {leaderboardEnabled ? 'Enabled — Hide Leaderboard' : 'Disabled — Show Leaderboard'}
          </button>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Top Performers</h3>
            <div className="space-y-2">
              {users.filter(item => item.role !== 'ADMIN').sort((a, b) => b.solvedCount - a.solvedCount).map((item, index) => (
                <div key={item.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-xs">
                  <div><b>#{index + 1} {item.name}</b><div className="text-slate-400">{item.email}</div></div>
                  <b className="text-emerald-600">{item.solvedCount} solved</b>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'courses' && (
        <div className="space-y-5">
          <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
            <div>
              <h2 className="font-semibold text-slate-900">Create Concept Course</h2>
              <p className="text-xs text-slate-500 mt-1">Add a course container with title, description, and an optional YouTube lesson.</p>
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <input value={courseTitle} onChange={e => setCourseTitle(e.target.value)} placeholder="Course title (e.g. Dynamic Programming)" className="px-3.5 py-2 text-xs border border-slate-200 rounded-lg" />
              <input value={courseDescription} onChange={e => setCourseDescription(e.target.value)} placeholder="Short description" className="px-3.5 py-2 text-xs border border-slate-200 rounded-lg" />
              <input value={courseVideoTitle} onChange={e => setCourseVideoTitle(e.target.value)} placeholder="YouTube lesson title (optional)" className="px-3.5 py-2 text-xs border border-slate-200 rounded-lg" />
              <input value={courseVideoUrl} onChange={e => setCourseVideoUrl(e.target.value)} placeholder="YouTube video URL (optional)" className="px-3.5 py-2 text-xs border border-slate-200 rounded-lg" />
            </div>
            <button onClick={saveCourse} disabled={loading || !courseTitle.trim()} className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg">Add Course</button>
          </div>
          {courseSections.map(section => (
            <div key={section.id} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between gap-3"><div><h3 className="font-semibold text-slate-900">{section.title}</h3>{section.description && <p className="text-xs text-slate-500 mt-1">{section.description}</p>}</div><button onClick={() => deleteCourse(section.id)} className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg" title="Delete course"><Trash2 className="w-4 h-4" /></button></div>
              <div className="grid gap-3 md:grid-cols-[1fr_1.4fr_auto]"><input value={videoTitle} onChange={e => setVideoTitle(e.target.value)} placeholder="YouTube lesson title" className="px-3.5 py-2 text-xs border border-slate-200 rounded-lg" /><input value={videoUrl} onChange={e => setVideoUrl(e.target.value)} placeholder="YouTube video URL" className="px-3.5 py-2 text-xs border border-slate-200 rounded-lg" /><button onClick={() => addCourseVideo(section)} disabled={loading} className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 rounded-lg">Add Video</button></div>
              <div className="space-y-2">{(section.chapters || []).map((chapter: any) => <div key={chapter.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"><span className="font-medium text-slate-800">{chapter.title}</span>{chapter.youtubeUrl && <a href={chapter.youtubeUrl} target="_blank" rel="noreferrer" className="text-rose-600 inline-flex items-center gap-1">Open Video <ExternalLink className="w-3 h-3" /></a>}<button onClick={() => deleteCourseVideo(section, chapter.id)} className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg" title="Delete lesson"><Trash2 className="w-4 h-4" /></button></div>)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
