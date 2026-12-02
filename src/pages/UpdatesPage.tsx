import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { UpdatePost } from '../types/client.js';
import { apiFetch } from '../utils/api.js';
import { AlertCircle, Bell, Plus, Trash2 } from 'lucide-react';

export const UpdatesPage: React.FC = () => {
  const { user } = useAuth();
  const [updates, setUpdates] = useState<UpdatePost[]>([]);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.role === 'ADMIN';

  const fetchUpdates = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await apiFetch('/api/updates');
      if (!res.ok) throw new Error('Failed to load updates');
      const data = await res.json();
      setUpdates(Array.isArray(data.updates) ? data.updates : []);
    } catch {
      setUpdates([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUpdates();
  }, [user?.id]);

  const handleCreateUpdate = async () => {
    if (!isAdmin || !title.trim() || !message.trim()) return;
    setSaving(true);
    try {
      const res = await apiFetch('/api/updates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim(), message: message.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create update');
      setUpdates(prev => [data.update, ...prev]);
      setTitle('');
      setMessage('');
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUpdate = async (id: string) => {
    if (!isAdmin) return;
    const confirmed = window.confirm('Delete this update?');
    if (!confirmed) return;

    try {
      const res = await apiFetch(`/api/updates/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setUpdates(prev => prev.filter(update => update.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const sortedUpdates = useMemo(
    () => [...updates].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [updates]
  );

  if (!user) {
    return (
      <div className="max-w-lg mx-auto py-16 px-4 text-center">
        <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
        <h2 className="text-base font-bold text-slate-900">Sign in required</h2>
        <p className="text-slate-500 mt-1">Please log in to view updates.</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="pb-4 border-b border-slate-200">
        <div className="flex items-center gap-2 text-amber-600">
          <Bell className="w-5 h-5" />
          <span className="text-xs font-semibold uppercase tracking-[0.2em]">Announcements</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mt-2">Updates</h1>
        <p className="text-xs text-slate-500 mt-1">
          {isAdmin
            ? 'Share new activity, announcements, and daily updates with your students.'
            : 'Stay updated with the latest activities, announcements, and daily news.'}
        </p>
      </div>

      {isAdmin && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 text-slate-800 font-semibold mb-4">
            <Plus className="w-4 h-4 text-emerald-600" />
            New Update
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Title</label>
              <input
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="Daily progress update, contest reminder..."
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Message</label>
              <textarea
                value={message}
                onChange={e => setMessage(e.target.value)}
                rows={5}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="Share the day’s activity, milestone, or instructions..."
              />
            </div>

            <button
              onClick={handleCreateUpdate}
              disabled={saving || !title.trim() || !message.trim()}
              className="px-4 py-2 rounded-xl bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Publishing...' : 'Publish Update'}
            </button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {loading ? (
          <div className="text-sm text-slate-500">Loading updates...</div>
        ) : sortedUpdates.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-8 text-center text-slate-500">
            No updates yet. Check back soon.
          </div>
        ) : (
          sortedUpdates.map(update => (
            <article key={update.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm relative">
              {isAdmin && (
                <button
                  onClick={() => handleDeleteUpdate(update.id)}
                  className="absolute top-4 right-4 text-slate-400 hover:text-rose-600 transition-colors"
                  aria-label="Delete update"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}

              <div className="pr-8">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-600 mb-2">
                  {new Date(update.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </div>
                <h2 className="text-xl font-bold text-slate-900">{update.title}</h2>
                <div className="mt-4 text-sm leading-7 text-slate-700 whitespace-pre-wrap">{update.message}</div>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
};
