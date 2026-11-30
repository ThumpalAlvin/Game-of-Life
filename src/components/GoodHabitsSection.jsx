import React, { useState } from 'react';
import {
  Check,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  generateAiHabitsForGoal,
  getConfiguredApiKey,
} from '../utils/roadmapGenerator';
import {
  IconPotionChalice,
  IconLanternFlame,
  IconSparkleRune,
  IconCompassMap,
} from './RpgIcons';

const HABIT_CATEGORIES = [
  { value: 'Discipline', label: 'Discipline (Disiplin)' },
  { value: 'Vitality', label: 'Vitality (Vitalitas & Fisik)' },
  { value: 'Wisdom', label: 'Wisdom (Wawasan & Bacaan)' },
  { value: 'Intelligence', label: 'Intelligence (Fokus & Skill)' },
  { value: 'Mindfulness', label: 'Mindfulness (Ketenangan Batin)' },
];

export default function GoodHabitsSection({
  habits = [],
  endGoalTitle = '',
  onToggleHabit,
  onAddHabit,
  onAddMultipleHabits,
  onDeleteHabit,
  onOpenApiKeyModal,
  roadmap = null,
  onOpenRoadmapTab = null,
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
      setError('Nama ritual kebiasaan wajib diisi.');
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
      setError(
        err.message || 'Gagal meminta rekomendasi kebiasaan dari Gemini AI.'
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const milestones = Array.isArray(roadmap?.milestones)
    ? roadmap.milestones
    : [];
  const currentDay = Number(roadmap?.currentDay) || 1;

  return (
    <div className="space-y-5">
      <section
        aria-label="Ritual Kebiasaan Baik (Good Habits)"
        className="rpg-surface rounded-2xl p-5 sm:p-6"
      >
        {/* Header */}
        <div className="flex flex-col gap-3 border-b border-[var(--border-ornate)] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
              <IconPotionChalice className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-rpg-serif text-lg font-bold text-[var(--text-primary)] sm:text-xl">
                  Ritual Kebiasaan
                </h2>
                <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-extrabold text-emerald-400">
                  {completedTodayCount}/{totalHabitsCount}
                </span>
                {earnedHabitXpToday > 0 && (
                  <span className="text-xs font-bold text-amber-400">
                    +{earnedHabitXpToday} XP
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Disiplin harian pembentuk karakter petualang
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAiRecommendHabits}
              disabled={isGeneratingAi}
              className="rpg-surface-inset inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-amber-400 transition hover:border-amber-500/50 disabled:opacity-60"
            >
              <IconSparkleRune className="h-3.5 w-3.5" />
              <span>{isGeneratingAi ? 'Meracik...' : 'Saran AI'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="rpg-surface-inset inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[var(--text-primary)] transition hover:border-amber-500/50 hover:text-amber-400"
            >
              {showAddForm ? (
                <X className="h-3.5 w-3.5" />
              ) : (
                <Plus className="h-3.5 w-3.5 text-emerald-400" />
              )}
              <span>{showAddForm ? 'Tutup' : 'Tambah'}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300">
            {error}
          </div>
        )}

        {/* Inline Add Ritual Form */}
        {showAddForm && (
          <form
            onSubmit={handleSubmit}
            className="rpg-surface-inset mt-4 space-y-3 rounded-xl p-4"
          >
            <h3 className="font-rpg-serif text-xs font-bold uppercase tracking-wider text-emerald-400">
              Tempa Ritual Kebiasaan Baru
            </h3>

            <div className="space-y-2.5">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Nama Ritual Kebiasaan <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Contoh: Deep Work Tanpa Distraksi HP"
                  className="mt-1 w-full rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-amber-500"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Takaran / Target Terukur Harian
                </label>
                <input
                  type="text"
                  value={targetMetric}
                  onChange={(e) => setTargetMetric(e.target.value)}
                  placeholder="Contoh: Minimal 45 menit fokus penuh"
                  className="mt-1 w-full rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-[11px] font-semibold text-[var(--text-muted)]">
                    Atribut Karakter
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-0.5 w-full rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                  >
                    {HABIT_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-muted)]">
                    Bonus XP
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    value={xp}
                    onChange={(e) => setXp(e.target.value)}
                    className="mt-0.5 w-full rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-bold text-amber-400"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-xl border border-[var(--border-ornate)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rpg-btn-gold rounded-xl px-3.5 py-1.5 text-xs font-bold"
              >
                Simpan Ritual
              </button>
            </div>
          </form>
        )}

        {/* Ritual Cards List */}
        {habits.length === 0 ? (
          <div className="rpg-surface-inset my-5 rounded-xl border-dashed p-6 text-center">
            <p className="text-sm font-semibold text-[var(--text-secondary)]">
              Belum ada ritual kebiasaan.
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Gunakan tombol <strong>Tambah</strong> atau <strong>Saran AI</strong> di atas.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {habits.map((habit) => (
              <div
                key={habit.id}
                className={`group flex items-start justify-between gap-3 rounded-xl border p-3.5 transition-all ${
                  habit.completedToday
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-[var(--border-ornate)] bg-[var(--bg-inset)] hover:border-amber-500/50'
                }`}
              >
                <label className="flex flex-1 cursor-pointer items-start gap-3 select-none">
                  <input
                    type="checkbox"
                    checked={Boolean(habit.completedToday)}
                    onChange={() => onToggleHabit(habit.id)}
                    className="sr-only"
                  />
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all ${
                      habit.completedToday
                        ? 'border-emerald-400 bg-emerald-500 text-slate-950 shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                        : 'border-amber-500/45 bg-[var(--bg-card)] text-transparent group-hover:border-amber-400'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>

                  <div className="flex-1">
                    <p
                      className={`text-sm font-bold leading-snug ${
                        habit.completedToday
                          ? 'text-[var(--text-muted)] line-through decoration-emerald-500/70'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {habit.title}
                    </p>
                    {habit.targetMetric && (
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        {habit.targetMetric}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-semibold text-emerald-400/90">
                        {habit.category}
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 font-bold text-amber-400">
                        <IconLanternFlame className="h-3 w-3" />
                        {habit.streak || 0} hari
                      </span>
                      {(habit.bestStreak || 0) > 0 && (
                        <span className="text-[10px] text-[var(--text-muted)]">
                          (Rekor: {habit.bestStreak})
                        </span>
                      )}
                    </div>
                  </div>
                </label>

                <div className="flex shrink-0 items-center gap-1">
                  <span
                    className={`rounded-lg border px-2 py-0.5 text-xs font-extrabold ${
                      habit.completedToday
                        ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                        : 'border-amber-500/35 bg-amber-500/15 text-amber-400'
                    }`}
                  >
                    +{habit.xp} XP
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteHabit(habit.id)}
                    title="Hapus ritual ini"
                    className="rounded-lg p-1 text-[var(--text-muted)] opacity-70 transition hover:text-rose-400 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Compact Active Chapter Chronicle Preview (if Roadmap exists) */}
      {milestones.length > 0 && (
        <section
          aria-label="Babak Kampanye Aktif"
          className="rpg-surface rounded-2xl p-5"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-ornate)] pb-3">
            <div className="flex items-center gap-2.5">
              <IconCompassMap className="h-5 w-5 text-amber-400" />
              <div>
                <h3 className="font-rpg-serif text-sm font-bold text-[var(--text-primary)]">
                  Babak Kampanye (Milestones)
                </h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Hari ke-{currentDay} dari {roadmap.durationDays}
                </p>
              </div>
            </div>
            {onOpenRoadmapTab && (
              <button
                type="button"
                onClick={onOpenRoadmapTab}
                className="text-xs font-bold text-amber-400 hover:underline"
              >
                Lihat Peta Lengkap &rarr;
              </button>
            )}
          </div>

          <ol className="relative mt-4 ml-2 space-y-2.5 border-l-2 border-amber-500/25 pl-4">
            {milestones.map((m, idx) => {
              const isCurrent =
                currentDay >= Number(m.startDay) &&
                currentDay <= Number(m.endDay);
              const isPast = currentDay > Number(m.endDay);

              return (
                <li key={m.id || idx} className="relative">
                  <span
                    className={`absolute -left-[23px] top-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border text-[8px] font-bold ${
                      isPast
                        ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                        : isCurrent
                        ? 'border-amber-300 bg-amber-500 text-slate-950 shadow-[0_0_8px_rgba(245,158,11,0.8)]'
                        : 'border-amber-500/40 bg-[var(--bg-card)] text-[var(--text-muted)]'
                    }`}
                  >
                    {isPast ? '✓' : ''}
                  </span>
                  <div
                    className={`rounded-xl border px-3 py-2 text-xs ${
                      isCurrent
                        ? 'border-amber-500/50 bg-amber-500/10 text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">
                        Babak {idx + 1}: {m.title}
                      </span>
                      <span className="shrink-0 text-[10px] font-semibold text-amber-400">
                        H{m.startDay}–H{m.endDay}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );
}
