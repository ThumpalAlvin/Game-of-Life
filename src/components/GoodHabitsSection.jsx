import React, { useState } from 'react';
import {
  HeartHandshake,
  CheckSquare,
  Square,
  Flame,
  Zap,
  Plus,
  Trash2,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { generateAiHabitsForGoal, getConfiguredApiKey } from '../utils/roadmapGenerator';

const HABIT_CATEGORIES = [
  { value: 'Discipline', label: 'Discipline (Disiplin)', badge: 'bg-violet-50 text-violet-700 ring-violet-200/70' },
  { value: 'Vitality', label: 'Vitality (Kesehatan & Fisik)', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200/70' },
  { value: 'Wisdom', label: 'Wisdom (Wawasan & Bacaan)', badge: 'bg-sky-50 text-sky-700 ring-sky-200/70' },
  { value: 'Intelligence', label: 'Intelligence (Fokus & Skill)', badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200/70' },
  { value: 'Mindfulness', label: 'Mindfulness (Mental & Refleksi)', badge: 'bg-amber-50 text-amber-700 ring-amber-200/70' },
];

export default function GoodHabitsSection({
  habits = [],
  endGoalTitle = '',
  onToggleHabit,
  onAddHabit,
  onAddMultipleHabits,
  onDeleteHabit,
  onOpenApiKeyModal,
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [targetMetric, setTargetMetric] = useState('');
  const [category, setCategory] = useState('Discipline');
  const [xp, setXp] = useState(20);
  const [error, setError] = useState('');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  const completedTodayCount = habits.filter((h) => h.completedToday).length;
  const totalHabitsCount = habits.length;
  const earnedHabitXpToday = habits
    .filter((h) => h.completedToday)
    .reduce((sum, h) => sum + Number(h.xp || 0), 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanMetric = targetMetric.trim();
    if (!cleanTitle) {
      setError('Nama kebiasaan baik wajib diisi.');
      return;
    }

    onAddHabit({
      title: cleanTitle,
      targetMetric: cleanMetric || 'Selesaikan minimal 1 sesi penuh hari ini',
      category,
      xp: Math.min(100, Math.max(5, Number(xp) || 20)),
    });

    setTitle('');
    setTargetMetric('');
    setError('');
    setShowAddForm(false);
  };

  const handleAiRecommendHabits = async () => {
    const { apiKey } = getConfiguredApiKey();
    if (!apiKey) {
      if (onOpenApiKeyModal) onOpenApiKeyModal();
      return;
    }

    setIsGeneratingAi(true);
    setError('');
    try {
      const aiHabits = await generateAiHabitsForGoal(
        endGoalTitle || 'Membangun Disiplin & Produktivitas Tinggi'
      );
      onAddMultipleHabits(aiHabits);
    } catch (err) {
      setError(err.message || 'Gagal meminta rekomendasi kebiasaan dari Gemini AI.');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  return (
    <section
      aria-label="Kebiasaan Baik (Good Habits Builder)"
      className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70">
            <HeartHandshake className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                Kebiasaan Baik (Good Habits)
              </h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200/60">
                {completedTodayCount} / {totalHabitsCount} Hari Ini
              </span>
              {earnedHabitXpToday > 0 && (
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                  +{earnedHabitXpToday} XP Kebiasaan
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Rutinitas positif harian yang diulang secara konsisten untuk membentuk karakter &amp; mendukung Tujuan Akhirmu
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAiRecommendHabits}
            disabled={isGeneratingAi}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
            {isGeneratingAi ? 'Menyusun dengan AI...' : 'Saran Kebiasaan AI'}
          </button>

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-600"
          >
            {showAddForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showAddForm ? 'Tutup Form' : 'Tambah Kebiasaan'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {/* Inline Form to Add New Good Habit */}
      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-5 space-y-4 rounded-xl border border-emerald-200/80 bg-emerald-50/30 p-4 sm:p-5"
        >
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
            🌱 Buat Kebiasaan Baik Baru yang Terukur
          </h3>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Nama Kebiasaan Baik <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Contoh: Bangun Pagi Jam 05:30 & Stretching"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Target Terukur Harian (KPI / Kuantitas)
              </label>
              <input
                type="text"
                value={targetMetric}
                onChange={(e) => setTargetMetric(e.target.value)}
                placeholder="Contoh: Minimal 15 menit peregangan + 1 gelas air putih"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Kategori Karakter
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-emerald-500"
              >
                {HABIT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Bobot XP Harian
              </label>
              <input
                type="number"
                min={5}
                max={100}
                value={xp}
                onChange={(e) => setXp(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
            >
              Simpan Kebiasaan
            </button>
          </div>
        </form>
      )}

      {/* Habits Grid */}
      {habits.length === 0 ? (
        <div className="my-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-7 text-center">
          <p className="text-sm font-medium text-slate-600">
            Belum ada kebiasaan baik yang terdaftar.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Klik tombol <strong>Tambah Kebiasaan</strong> atau <strong>Saran Kebiasaan AI</strong> di atas untuk mulai membangun rutinitas positif.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {habits.map((habit) => {
            const catObj =
              HABIT_CATEGORIES.find((c) => c.value === habit.category) ||
              HABIT_CATEGORIES[0];

            return (
              <div
                key={habit.id}
                className={`group flex flex-col justify-between rounded-xl border p-4 transition-all duration-200 ${
                  habit.completedToday
                    ? 'border-emerald-300 bg-emerald-50/50 shadow-sm'
                    : 'border-slate-200/90 bg-white hover:border-emerald-300 hover:bg-slate-50/40'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <label className="flex flex-1 cursor-pointer items-start gap-3 select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(habit.completedToday)}
                      onChange={() => onToggleHabit(habit.id)}
                      className="sr-only"
                    />
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition-colors ${
                        habit.completedToday
                          ? 'text-emerald-600'
                          : 'text-slate-400 group-hover:text-emerald-600'
                      }`}
                    >
                      {habit.completedToday ? (
                        <CheckSquare className="h-5 w-5 fill-emerald-600 text-white" />
                      ) : (
                        <Square className="h-5 w-5" />
                      )}
                    </span>

                    <div className="flex-1">
                      <p
                        className={`text-sm font-bold leading-snug ${
                          habit.completedToday
                            ? 'text-emerald-950 line-through decoration-emerald-500/70'
                            : 'text-slate-900'
                        }`}
                      >
                        {habit.title}
                      </p>
                      {habit.targetMetric && (
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                          <Target className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span>{habit.targetMetric}</span>
                        </p>
                      )}
                    </div>
                  </label>

                  <button
                    type="button"
                    onClick={() => onDeleteHabit(habit.id)}
                    title="Hapus kebiasaan ini"
                    className="rounded-lg p-1 text-slate-400 opacity-70 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Bottom row: Category, Habit Streak, Best Streak & XP */}
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${catObj.badge}`}
                    >
                      {habit.category}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                        habit.streak > 0
                          ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Flame className="h-3 w-3 text-amber-500" />
                      {habit.streak || 0} Hari
                    </span>

                    {(habit.bestStreak || 0) > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        <Trophy className="h-2.5 w-2.5 text-slate-500" />
                        Rekor: {habit.bestStreak}
                      </span>
                    )}
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                      habit.completedToday
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-indigo-50 text-indigo-700'
                    }`}
                  >
                    <Zap className="h-3 w-3" />+{habit.xp} XP
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
