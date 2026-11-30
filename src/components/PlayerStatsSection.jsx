import React from 'react';
import { Trophy, Flame, Zap, CheckCircle2, Clock, TrendingUp } from 'lucide-react';
import { formatDisplayDate } from '../utils/gamification';

function getPlayerRankTitle(level) {
  if (level >= 10) return 'Grandmaster of Life';
  if (level >= 7) return 'Elite Architect';
  if (level >= 5) return 'Seasoned Vanguard';
  if (level >= 3) return 'Focused Explorer';
  if (level >= 2) return 'Rising Apprentice';
  return 'Novice Adventurer';
}

export default function PlayerStatsSection({
  xpStats,
  dailyStrike,
  hasStrikeToday,
  lastStrikeDate,
  currentDate,
}) {
  const {
    level,
    totalXp,
    currentLevelXp,
    xpForNextLevel,
    xpRemainingForNextLevel,
    progressPercentage,
  } = xpStats;

  const rankTitle = getPlayerRankTitle(level);

  return (
    <section aria-label="Player Stats & Daily Strike" className="grid grid-cols-1 gap-5 md:grid-cols-12">
      {/* Left Card: Player Level & XP Progress (7 cols on tablet/laptop) */}
      <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm md:col-span-7">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-200">
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Player Status
                  </span>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-100">
                    {rankTitle}
                  </span>
                </div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <h3 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                    Level {level}
                  </h3>
                  <span className="text-xs font-medium text-slate-500">
                    (100 XP / Level)
                  </span>
                </div>
              </div>
            </div>

            {/* Total XP Pill */}
            <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2">
              <Zap className="h-4 w-4 text-amber-500" />
              <div className="text-right">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  Total XP
                </p>
                <p className="text-base font-bold text-slate-900" data-testid="total-xp-value">
                  {totalXp} <span className="text-xs font-semibold text-slate-500">XP</span>
                </p>
              </div>
            </div>
          </div>

          {/* Visual XP Progress Bar */}
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-slate-700">
                <TrendingUp className="h-3.5 w-3.5 text-indigo-600" />
                Progres Level {level} ke Level {level + 1}
              </span>
              <span className="text-indigo-700">
                {currentLevelXp} / {xpForNextLevel} XP ({progressPercentage}%)
              </span>
            </div>

            <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-slate-100 p-0.5 ring-1 ring-inset ring-slate-200/70">
              <div
                role="progressbar"
                aria-valuenow={currentLevelXp}
                aria-valuemin={0}
                aria-valuemax={xpForNextLevel}
                style={{ width: `${progressPercentage}%` }}
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-violet-500 to-sky-500 transition-all duration-500 ease-out"
              />
            </div>

            <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
              <span>0 XP</span>
              <span className="font-medium text-slate-600">
                Butuh <strong className="font-semibold text-indigo-600">{xpRemainingForNextLevel} XP</strong> lagi untuk naik ke Level {level + 1}
              </span>
              <span>100 XP</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Card: Daily Strike / Streak Harian (5 cols on tablet/laptop) */}
      <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm md:col-span-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-colors duration-300 ${
                  hasStrikeToday
                    ? 'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm shadow-amber-200'
                    : dailyStrike > 0
                    ? 'bg-amber-50 text-amber-600 ring-1 ring-amber-200'
                    : 'bg-slate-100 text-slate-400 ring-1 ring-slate-200'
                }`}
              >
                <Flame className="h-6 w-6" />
              </div>
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Daily Strike
                </span>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <h3
                    className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
                    data-testid="daily-strike-count"
                  >
                    {dailyStrike}
                  </h3>
                  <span className="text-sm font-semibold text-slate-600">
                    Hari Beruntun
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Strike Status Badge for Today */}
          <div className="mt-5">
            {hasStrikeToday ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-emerald-900">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="text-xs font-bold text-emerald-900">
                    Sudah Strike Hari Ini!
                  </p>
                  <p className="text-[11px] text-emerald-700">
                    Streak harianmu aman untuk {formatDisplayDate(currentDate)}.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 rounded-xl border border-amber-200/90 bg-amber-50/70 px-3.5 py-2.5 text-amber-900">
                <Clock className="h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <p className="text-xs font-bold text-amber-900">
                    Belum Strike Hari Ini
                  </p>
                  <p className="text-[11px] text-amber-800">
                    {dailyStrike > 0
                      ? 'Selesaikan 1 misi hari ini untuk lanjutkan streak (+1)!'
                      : 'Selesaikan 1 misi pertama hari ini untuk memulai streak!'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          <span>
            Terakhir Strike:{' '}
            <strong className="font-semibold text-slate-700">
              {lastStrikeDate ? formatDisplayDate(lastStrikeDate) : 'Belum pernah'}
            </strong>
          </span>
        </div>
      </div>
    </section>
  );
}
