import React from 'react';
import {
  CheckSquare,
  Square,
  Zap,
  Trash2,
  Sparkles,
  Award,
  Clock,
  Coffee,
  FastForward,
} from 'lucide-react';

const CATEGORY_STYLES = {
  Intelligence: 'bg-indigo-50 text-indigo-700 ring-indigo-200/60',
  Vitality: 'bg-emerald-50 text-emerald-700 ring-emerald-200/60',
  Wisdom: 'bg-sky-50 text-sky-700 ring-sky-200/60',
  Discipline: 'bg-violet-50 text-violet-700 ring-violet-200/60',
  Custom: 'bg-amber-50 text-amber-700 ring-amber-200/60',
};

export default function DailyQuestsSection({
  quests,
  onToggleQuest,
  onDeleteQuest,
  hasStrikeToday,
  roadmap = null,
  onAdvanceDay = null,
}) {
  const completedCount = quests.filter((q) => q.completed).length;
  const totalCount = quests.length;
  const totalEarnedToday = quests
    .filter((q) => q.completed)
    .reduce((acc, q) => acc + Number(q.xp || 0), 0);
  const totalAvailableXp = quests.reduce(
    (acc, q) => acc + Number(q.xp || 0),
    0
  );
  const totalEstimatedMinutes = quests.reduce(
    (acc, q) => acc + Number(q.estimatedMinutes || 0),
    0
  );

  const currentDayNum = Number(roadmap?.currentDay) || null;
  const totalDaysNum = Number(roadmap?.durationDays) || null;
  const currentRoadmapDay =
    roadmap && Array.isArray(roadmap.days)
      ? roadmap.days.find((d) => Number(d.dayNumber) === currentDayNum)
      : null;
  const isRestDay = Boolean(currentRoadmapDay?.isRestDay);

  return (
    <section
      aria-label="Daily Quests List"
      className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
              Daily Quests
            </h2>
            {roadmap && (
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200/60">
                Roadmap Hari ke-{currentDayNum} / {totalDaysNum}
              </span>
            )}
            {isRestDay && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-bold text-sky-800">
                <Coffee className="h-3 w-3" />
                Rest / Recovery Day
              </span>
            )}
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {completedCount} / {totalCount} Selesai
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {currentRoadmapDay
              ? `Fokus Hari ke-${currentDayNum} (${currentRoadmapDay.dayName}): ${currentRoadmapDay.milestoneTitle}`
              : 'Centang misi yang telah diselesaikan untuk meraih XP dan menjaga Daily Strike.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {totalEstimatedMinutes > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              Total: {totalEstimatedMinutes} Menit
            </span>
          )}
          {!hasStrikeToday && totalCount > 0 && !isRestDay && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200/80">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              Misi pertama hari ini = +1 Daily Strike
            </span>
          )}
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50/80 px-3 py-1.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-100">
            <Award className="h-3.5 w-3.5 text-indigo-600" />
            XP Hari Ini: {totalEarnedToday} / {totalAvailableXp} XP
          </div>
        </div>
      </div>

      {/* Rest / Recovery Day Banner when currentDay falls on non-active study day */}
      {isRestDay && (
        <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/80 p-4 text-sky-950 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Coffee className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" />
            <div>
              <p className="text-xs font-bold sm:text-sm">
                Hari Istirahat (Rest / Recovery Day) — Daily Strike Kamu Aman!
              </p>
              <p className="mt-0.5 text-xs text-sky-800">
                Hari ini tidak termasuk jadwal belajar aktifmu. Kamu boleh mengambil misi ringan opsional di bawah untuk tambahan XP, atau langsung lanjut ke hari berikutnya tanpa merugikan streak.
              </p>
            </div>
          </div>

          {onAdvanceDay && currentDayNum < totalDaysNum && (
            <button
              type="button"
              onClick={onAdvanceDay}
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl bg-sky-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-sky-800 sm:self-center"
            >
              <FastForward className="h-3.5 w-3.5" />
              Lanjut ke Hari ke-{currentDayNum + 1}
            </button>
          )}
        </div>
      )}

      {/* Quests List */}
      {quests.length === 0 ? (
        <div className="my-8 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center">
          <p className="text-sm font-medium text-slate-600">
            Belum ada misi harian di daftar ini.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Gunakan Smart Roadmap Planner di atas atau form Dev / Testing Controls untuk menambahkan misi.
          </p>
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          {quests.map((quest) => {
            const badgeStyle =
              CATEGORY_STYLES[quest.category] ||
              'bg-slate-100 text-slate-700 ring-slate-200';

            return (
              <li
                key={quest.id}
                className={`group flex items-center justify-between gap-3 rounded-xl border p-4 transition-all duration-200 ${
                  quest.completed
                    ? 'border-emerald-200/90 bg-emerald-50/40'
                    : quest.isOptional
                    ? 'border-sky-200/90 bg-sky-50/30 hover:border-sky-300'
                    : 'border-slate-200/90 bg-white hover:border-indigo-200 hover:bg-slate-50/60'
                }`}
              >
                <label
                  htmlFor={`quest-check-${quest.id}`}
                  className="flex flex-1 cursor-pointer items-start gap-3.5 select-none"
                >
                  <input
                    id={`quest-check-${quest.id}`}
                    type="checkbox"
                    checked={quest.completed}
                    onChange={() => onToggleQuest(quest.id)}
                    className="sr-only"
                  />
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition-colors ${
                      quest.completed
                        ? 'text-emerald-600'
                        : 'text-slate-400 group-hover:text-indigo-600'
                    }`}
                  >
                    {quest.completed ? (
                      <CheckSquare className="h-5 w-5 fill-emerald-600 text-white" />
                    ) : (
                      <Square className="h-5 w-5" />
                    )}
                  </span>

                  <div className="flex-1">
                    <p
                      className={`text-sm font-semibold leading-snug transition-colors sm:text-base ${
                        quest.completed
                          ? 'text-slate-500 line-through decoration-emerald-500/70'
                          : 'text-slate-900'
                      }`}
                    >
                      {quest.title}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      {quest.category && (
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${badgeStyle}`}
                        >
                          {quest.category}
                        </span>
                      )}
                      {quest.estimatedMinutes && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                          <Clock className="h-3 w-3 text-slate-500" />
                          {quest.estimatedMinutes} Menit
                        </span>
                      )}
                      {quest.isOptional && (
                        <span className="inline-flex items-center rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
                          Opsional (Rest Day)
                        </span>
                      )}
                      {quest.completed && (
                        <span className="text-[11px] font-semibold text-emerald-700">
                          ✓ Selesai (+{quest.xp} XP diperoleh)
                        </span>
                      )}
                    </div>
                  </div>
                </label>

                <div className="flex shrink-0 items-center gap-2">
                  {/* XP Weight Badge */}
                  <span
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                      quest.completed
                        ? 'bg-emerald-100/80 text-emerald-800'
                        : 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100'
                    }`}
                  >
                    <Zap className="h-3.5 w-3.5" />+{quest.xp} XP
                  </span>

                  {/* Optional Remove Quest Button */}
                  <button
                    type="button"
                    onClick={() => onDeleteQuest(quest.id)}
                    title="Hapus misi ini"
                    aria-label={`Hapus misi ${quest.title}`}
                    className="rounded-lg p-1.5 text-slate-400 opacity-75 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
