import React, { useEffect, useMemo, useState } from 'react';
import { Trophy } from 'lucide-react';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserProfileDoc } from '../context/AppContext';
import { formatSolveTime } from '../lib/rubikEngine';
import { formatVietnamDate, getAuthoritativeNowMs, getVietnamMonthKey } from '../lib/vietnamTime';

type RankCategory = 'bestSingle' | 'bestAo5' | 'bestAo12' | 'improvement' | 'totalSolves';

export function LeaderboardPage() {
  const [profiles, setProfiles] = useState<UserProfileDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<RankCategory>('bestSingle');
  const [timeScope, setTimeScope] = useState<'ALL' | 'MONTH'>('ALL');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const snap = await getDocs(query(collection(db, 'userProfiles'), limit(100)));
        if (active) {
          setProfiles(snap.docs.map((d) => d.data() as UserProfileDoc));
        }
      } catch {
        if (active) setProfiles([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const currentMonthKey = getVietnamMonthKey(getAuthoritativeNowMs());

  const ranked = useMemo(() => {
    const filtered = profiles.filter((p) => {
      if (category === 'bestSingle') {
        if (!p.bestSingleMs || p.bestSingleMs <= 0) return false;
        if (timeScope === 'MONTH' && p.bestSingleDateMs) {
          return getVietnamMonthKey(p.bestSingleDateMs) === currentMonthKey;
        }
        return true;
      }
      if (category === 'bestAo5') {
        if (!p.bestAo5Ms || p.bestAo5Ms <= 0) return false;
        if (timeScope === 'MONTH' && p.bestAo5DateMs) {
          return getVietnamMonthKey(p.bestAo5DateMs) === currentMonthKey;
        }
        return true;
      }
      if (category === 'bestAo12') {
        if (!p.bestAo12Ms || p.bestAo12Ms <= 0) return false;
        if (timeScope === 'MONTH' && p.bestAo12DateMs) {
          return getVietnamMonthKey(p.bestAo12DateMs) === currentMonthKey;
        }
        return true;
      }
      if (category === 'improvement') {
        return (p.improvementMs || 0) > 0;
      }
      return (p.totalSolves || 0) > 0;
    });

    return [...filtered].sort((a, b) => {
      if (category === 'bestSingle') return (a.bestSingleMs || 9e9) - (b.bestSingleMs || 9e9);
      if (category === 'bestAo5') return (a.bestAo5Ms || 9e9) - (b.bestAo5Ms || 9e9);
      if (category === 'bestAo12') return (a.bestAo12Ms || 9e9) - (b.bestAo12Ms || 9e9);
      if (category === 'improvement') return (b.improvementMs || 0) - (a.improvementMs || 0);
      return (b.totalSolves || 0) - (a.totalSolves || 0);
    });
  }, [profiles, category, timeScope, currentMonthKey]);

  return (
    <div className="max-w-6xl mx-auto py-10 px-4 sm:px-6 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold text-slate-900 flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-amber-500" />
            Bảng xếp hạng Rubik 3x3
          </h1>
          <p className="text-xs text-slate-500">
            Cập nhật trực tiếp từ các phiên bấm giờ hợp lệ của cộng đồng PHUCRUBIKWEB.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200 text-xs self-start shadow-xs">
          <button
            onClick={() => setTimeScope('ALL')}
            className={`px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer ${
              timeScope === 'ALL' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Toàn thời gian
          </button>
          <button
            onClick={() => setTimeScope('MONTH')}
            className={`px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer ${
              timeScope === 'MONTH' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Trong tháng ({currentMonthKey})
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'bestSingle' as const, label: 'Single nhanh nhất' },
          { id: 'bestAo5' as const, label: 'Ao5 nhanh nhất' },
          { id: 'bestAo12' as const, label: 'Ao12 nhanh nhất' },
          { id: 'improvement' as const, label: 'Tiến bộ nhiều nhất' },
          { id: 'totalSolves' as const, label: 'Nhiều lượt giải nhất' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setCategory(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              category === tab.id
                ? 'border-violet-300 bg-violet-50 text-violet-800'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Đang tải dữ liệu xếp hạng...</div>
        ) : ranked.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Chưa có thành tích nào được ghi nhận cho hạng mục này. Hãy hoàn thành lượt giải đầu tiên trên Rubik Timer!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] text-slate-500 bg-slate-50">
                  <th className="py-3.5 px-4">Hạng</th>
                  <th className="py-3.5 px-4">Vận động viên</th>
                  <th className="py-3.5 px-4 text-right">Thành tích</th>
                  <th className="py-3.5 px-4 text-right">Ngày đạt thành tích (UTC+7)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {ranked.map((p, idx) => {
                  const metricDisplay =
                    category === 'bestSingle'
                      ? formatSolveTime(p.bestSingleMs)
                      : category === 'bestAo5'
                      ? formatSolveTime(p.bestAo5Ms)
                      : category === 'bestAo12'
                      ? formatSolveTime(p.bestAo12Ms)
                      : category === 'improvement'
                      ? `-${formatSolveTime(p.improvementMs)}`
                      : `${p.totalSolves} lượt`;

                  const dateMs =
                    category === 'bestSingle'
                      ? p.bestSingleDateMs || p.joinedAtMs
                      : category === 'bestAo5'
                      ? p.bestAo5DateMs || p.joinedAtMs
                      : category === 'bestAo12'
                      ? p.bestAo12DateMs || p.joinedAtMs
                      : p.joinedAtMs;

                  return (
                    <tr key={p.uid} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-700">#{idx + 1}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.avatarUrl || '/src/assets/images/avatar_champion_1_1796464398401.jpg'}
                            alt={p.displayName}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-lg object-cover border border-slate-200"
                          />
                          <div>
                            <div className="font-semibold text-slate-900">{p.displayName}</div>
                            <div className="font-mono text-[11px] text-slate-500">@{p.username}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-sm font-bold text-violet-700 tabular-nums">
                        {metricDisplay}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-slate-500">
                        {formatVietnamDate(dateMs)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
