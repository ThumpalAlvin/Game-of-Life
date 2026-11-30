import React, { useState } from 'react';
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
  Plus,
  Target,
  X,
  Map,
} from 'lucide-react';

const CATEGORY_STYLES = {
  Intelligence: 'bg-indigo-50 text-indigo-700 ring-indigo-200/60',
  Vitality: 'bg-emerald-50 text-emerald-700 ring-emerald-200/60',
  Wisdom: 'bg-sky-50 text-sky-700 ring-sky-200/60',
  Discipline: 'bg-violet-50 text-violet-700 ring-violet-200/60',
  Mindfulness: 'bg-amber-50 text-amber-700 ring-amber-200/60',
  Custom: 'bg-slate-100 text-slate-700 ring-slate-200/60',
};

export default function DailyQuestsSection({
  quests,
  onToggleQuest,
  onAddQuest,
  onDeleteQuest,
  hasStrikeToday,
  roadmap = null,
  onAdvanceDay = null,
  onOpenRoadmapTab = null,
}) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState('');
  const [measurableTarget, setMeasurableTarget] = useState('');
  const [xp, setXp] = useState(30);
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);
  const [category, setCategory] = useState('Intelligence');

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

  const handleCreateQuest = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddQuest({
      title: title.trim(),
      measurableTarget:
        measurableTarget.trim() ||
        `Target Terukur: Selesaikan dalam ${estimatedMinutes || 30} menit fokus penuh.`,
      xp: Math.max(5, Number(xp) || 30),
      estimatedMinutes: Math.max(5, Number(estimatedMinutes) || 30),
      category,
    });
    setTitle('');
    setMeasurableTarget('');
    setShowAddModal(false);
  };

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
              Daily Quests (Misi Harian)
            </h2>
            {roadmap && (
              <button
                type="button"
                onClick={onOpenRoadmapTab}
                className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200/60 transition hover:bg-indigo-100"
              >
                <Map className="h-3 w-3" />
                Hari ke-{currentDayNum} / {totalDaysNum}
              </button>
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
              : 'Selesaikan langkah-langkah terukur hari ini untuk meraih XP dan menjaga Daily Strike.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {totalEstimatedMinutes > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              {totalEstimatedMinutes} Menit
            </span>
          )}
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50/80 px-3 py-1.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-100">
            <Award className="h-3.5 w-3.5 text-indigo-600" />
            {totalEarnedToday} / {totalAvailableXp} XP
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
          >
            {showAddModal ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showAddModal ? 'Tutup' : 'Tambah Misi'}
          </button>

          {onAdvanceDay && (!roadmap || currentDayNum < totalDaysNum) && (
            <button
              type="button"
              onClick={onAdvanceDay}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-600"
              title="Pindah ke jadwal hari berikutnya"
            >
              <FastForward className="h-3.5 w-3.5" />
              Hari Berikutnya
            </button>
          )}
        </div>
      </div>

      {/* Inline Add Manual Quest Form */}
      {showAddModal && (
        <form
          onSubmit={handleCreateQuest}
          className="mt-5 space-y-3.5 rounded-xl border border-indigo-100 bg-indigo-50/30 p-4 sm:p-5"
        >
          <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900">
            ➕ Tambah Misi Harian Spesifik
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Langkah / Misi Konkret <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Kerjakan 3 Latihan Asynchronous JavaScript"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Target Terukur (Indikator Selesai)
              </label>
              <input
                type="text"
                value={measurableTarget}
                onChange={(e) => setMeasurableTarget(e.target.value)}
                placeholder="Contoh: 3 fungsi berjalan tanpa bug & lulus uji input"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Estimasi Durasi (Menit)
              </label>
              <input
                type="number"
                min={5}
                max={480}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Bobot XP
              </label>
              <input
                type="number"
                min={5}
                max={500}
                value={xp}
                onChange={(e) => setXp(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Kategori Atribut
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
              >
                <option value="Intelligence">Intelligence</option>
                <option value="Discipline">Discipline</option>
                <option value="Wisdom">Wisdom</option>
                <option value="Vitality">Vitality</option>
                <option value="Custom">Custom</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
            >
              Simpan Misi
            </button>
          </div>
        </form>
      )}

      {/* Rest / Recovery Day Banner */}
      {isRestDay && (
        <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/80 p-4 text-sky-950 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Coffee className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" />
            <div>
              <p className="text-xs font-bold sm:text-sm">
                Hari Istirahat (Rest / Recovery Day) — Daily Strike Kamu Aman!
              </p>
              <p className="mt-0.5 text-xs text-sky-800">
                Hari ini tidak termasuk jadwal belajar aktifmu. Kamu boleh mengambil misi ringan opsional di bawah untuk tambahan XP, atau langsung lanjut ke hari berikutnya tanpa penalti streak.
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
            Klik tombol <strong>Tambah Misi</strong> di atas atau buka menu <strong>Smart Roadmap &amp; Planner</strong> di Navbar untuk men-generate kurikulum harian dengan Gemini AI.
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
                      className={`text-sm font-bold leading-snug transition-colors sm:text-base ${
                        quest.completed
                          ? 'text-slate-500 line-through decoration-emerald-500/70'
                          : 'text-slate-900'
                      }`}
                    >
                      {quest.title}
                    </p>

                    {quest.measurableTarget && (
                      <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-600">
                        <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
                        <span>{quest.measurableTarget}</span>
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-2">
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

                  {/* Remove Quest Button */}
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
