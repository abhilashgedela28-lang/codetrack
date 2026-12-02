import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { LeaderboardEntry, LeaderboardResponse } from '../types/client.js';
import { apiFetch } from '../utils/api.js';
import { AlertCircle, Crown, Medal, Trophy } from 'lucide-react';

export const LeaderboardPage: React.FC = () => {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadLeaderboard = async () => {
      if (!user) return;
      setLoading(true);
      try {
        const res = await apiFetch('/api/leaderboard');
        if (!res.ok) throw new Error('Failed to load leaderboard');
        setLeaderboard(await res.json());
      } catch {
        setLeaderboard(null);
      } finally {
        setLoading(false);
      }
    };
    loadLeaderboard();
  }, [user?.id]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto py-16 px-4 text-center">
        <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
        <h2 className="text-base font-bold text-slate-900">Sign in required</h2>
        <p className="text-slate-500 mt-1">Please log in to view the leaderboard.</p>
      </div>
    );
  }

  const entries = leaderboard?.entries || [];
  const topThree = [
    entries.find(entry => entry.rank === 1),
    entries.find(entry => entry.rank === 2),
    entries.find(entry => entry.rank === 3),
  ].filter((entry): entry is LeaderboardEntry => Boolean(entry));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <div className="flex items-center gap-2 text-amber-600">
          <Trophy className="w-5 h-5" />
          <span className="text-xs font-semibold uppercase tracking-[0.2em]">Competitive Rankings</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mt-2">Leaderboard</h1>
        <p className="text-xs text-slate-500 mt-1">Ranking based on problems solved inside CodeTrack.</p>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">Loading rankings...</div>
      ) : !leaderboard?.enabled ? (
        <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-10 text-center">
          <Trophy className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <h2 className="font-semibold text-slate-800">Leaderboard is currently hidden</h2>
          <p className="text-sm text-slate-500 mt-1">The administrator has disabled public rankings.</p>
        </div>
      ) : (
        <>
          {topThree.length > 0 && (
            <div className="rounded-3xl border border-slate-800 bg-slate-950 px-3 py-9 sm:px-8 sm:py-12 shadow-xl shadow-slate-200/60">
              <div className="mb-10 text-center">
                <div className="text-xs font-bold uppercase tracking-[0.24em] text-amber-400">Top 3 Competitors</div>
              </div>

              <div className="mx-auto grid max-w-3xl grid-cols-3 items-end gap-2 sm:gap-5">
                {[topThree.find(entry => entry.rank === 2), topThree.find(entry => entry.rank === 1), topThree.find(entry => entry.rank === 3)].map((entry, position) => {
                  if (!entry) return <div key={`empty-${position}`} />;

                  const isFirst = entry.rank === 1;
                  const isSecond = entry.rank === 2;
                  const cardStyle = isFirst
                    ? 'h-52 border-amber-300 bg-gradient-to-b from-amber-100 to-white shadow-[0_18px_50px_rgba(245,158,11,0.25)]'
                    : isSecond
                      ? 'h-42 border-sky-300 bg-gradient-to-b from-sky-100 to-white shadow-[0_14px_40px_rgba(14,165,233,0.18)] translate-y-5'
                      : 'h-38 border-orange-300 bg-gradient-to-b from-orange-100 to-white shadow-[0_14px_40px_rgba(249,115,22,0.18)] translate-y-9';
                  const medalStyle = isFirst
                    ? 'h-16 w-16 bg-amber-400 text-slate-950 ring-4 ring-amber-200 sm:h-20 sm:w-20'
                    : isSecond
                      ? 'h-14 w-14 bg-sky-500 text-white ring-4 ring-sky-200 sm:h-16 sm:w-16'
                      : 'h-14 w-14 bg-orange-500 text-white ring-4 ring-orange-200 sm:h-16 sm:w-16';

                  return (
                    <div key={entry.userId} className="flex justify-center">
                      <div className={`relative flex w-full flex-col items-center justify-end rounded-2xl border px-2 pb-4 text-center sm:rounded-3xl sm:px-4 sm:pb-5 ${cardStyle}`}>
                        <div className={`absolute -top-8 flex items-center justify-center rounded-full shadow-lg sm:-top-10 ${medalStyle}`}>
                          {isFirst ? <Crown className="h-7 w-7 sm:h-9 sm:w-9" /> : <Medal className="h-6 w-6 sm:h-7 sm:w-7" />}
                        </div>
                        <div className={`mb-2 rounded-full px-2 py-1 text-[9px] font-black uppercase tracking-wider ${isFirst ? 'bg-amber-500 text-slate-950' : isSecond ? 'bg-sky-500 text-white' : 'bg-orange-500 text-white'}`}>
                          Rank #{entry.rank}
                        </div>
                        <div className="max-w-full px-1 break-words text-sm font-bold leading-tight text-slate-950 sm:text-lg">
                          {entry.name?.trim() || 'Unnamed competitor'}
                        </div>
                        <div className="mt-2 text-2xl font-black text-slate-950 sm:text-3xl">{entry.solvedCount}</div>
                        <div className="text-[9px] font-semibold text-slate-500 sm:text-xs">problems solved</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {leaderboard.currentUserRank && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-slate-900 text-white rounded-2xl p-5">
                <div className="text-xs text-slate-300">Your Rank</div>
                <div className="text-3xl font-bold mt-1">#{leaderboard.currentUserRank}</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <div className="text-xs text-slate-500">Problems Solved</div>
                <div className="text-3xl font-bold text-slate-900 mt-1">{leaderboard.currentUserSolvedCount}</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <div className="text-xs text-slate-500">Registered Competitors</div>
                <div className="text-3xl font-bold text-slate-900 mt-1">{leaderboard.totalUsers}</div>
              </div>
            </div>
          )}

          {entries.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-10 text-center text-slate-500">No solved problems recorded yet.</div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <tr>
                      <th className="py-3 px-5 font-semibold">Rank</th>
                      <th className="py-3 px-4 font-semibold">User</th>
                      <th className="py-3 px-3 font-semibold text-center">Easy</th>
                      <th className="py-3 px-3 font-semibold text-center">Medium</th>
                      <th className="py-3 px-3 font-semibold text-center">Hard</th>
                      <th className="py-3 px-5 font-semibold text-right">Solved</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {entries.map((entry: LeaderboardEntry) => (
                      <tr key={entry.userId} className={entry.userId === user.id ? 'bg-emerald-50/60' : 'hover:bg-slate-50'}>
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-2">
                            {entry.rank === 1 ? <Crown className="w-4 h-4 text-amber-500" /> : entry.rank === 2 ? <Medal className="w-4 h-4 text-slate-400" /> : entry.rank === 3 ? <Medal className="w-4 h-4 text-orange-500" /> : null}
                            <span className="font-bold text-slate-900">#{entry.rank}</span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="font-semibold text-slate-900">{entry.name}</div>
                          {entry.userId === user.id && <div className="text-[10px] uppercase font-bold text-emerald-600">You</div>}
                        </td>
                        <td className="py-4 px-3 text-center text-emerald-700 font-semibold">{entry.easy}</td>
                        <td className="py-4 px-3 text-center text-amber-700 font-semibold">{entry.medium}</td>
                        <td className="py-4 px-3 text-center text-rose-700 font-semibold">{entry.hard}</td>
                        <td className="py-4 px-5 text-right"><span className="inline-flex min-w-9 justify-center rounded-full bg-slate-900 text-white px-2.5 py-1 text-sm font-bold">{entry.solvedCount}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
