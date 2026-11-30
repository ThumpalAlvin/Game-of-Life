import React, { useState, useEffect } from 'react';
import {
  Edit3,
  Check,
  X,
  FastForward,
} from 'lucide-react';
import {
  formatDisplayDate,
  getAdventurerRank,
} from '../utils/gamification';
import {
  IconCrestShield,
  IconCrossedSwords,
  IconScrollBook,
  IconCompassMap,
  IconLanternFlame,
  IconCrownRank,
  IconSparkleRune,
} from './RpgIcons';

function RankCrestIcon({ crest, className = 'w-7 h-7' }) {
  if (crest === 'crown') return <IconCrownRank className={className} />;
  if (crest === 'shield') return <IconCrestShield className={className} />;
  if (crest === 'swords') return <IconCrossedSwords className={className} />;
  if (crest === 'compass') return <IconCompassMap className={className} />;
  return <IconScrollBook className={className} />;
}

export default function PlayerStatsSection({
  xpStats,
  dailyStrike,
  hasStrikeToday,
  lastStrikeDate,
  currentDate,
  endGoal,
  onUpdateEndGoal,
  roadmap,
  currentRoadmapDayObj,
  onOpenRoadmapTab,
  onAdvanceDay,
}) {
  const {
    level,
    totalXp,
    currentLevelXp,
    xpForNextLevel,
    xpRemainingForNextLevel,
    progressPercentage,
  } = xpStats;

  const rank = getAdventurerRank(level);

  // Inline End Goal editing state
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [title, setTitle] = useState(endGoal?.title || '');
  const [category, setCategory] = useState(endGoal?.category || 'Grand Quest');
  const [targetNote, setTargetNote] = useState(endGoal?.targetNote || '');
  const [error, setError] = useState('');

  useEffect(() => {
    setTitle(endGoal?.title || '');
    setCategory(endGoal?.category || 'Grand Quest');
    setTargetNote(endGoal?.targetNote || '');
  }, [endGoal]);

  const handleSaveGoal = (e) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Tujuan Akhir tidak boleh kosong.');
      return;
    }
    if (onUpdateEndGoal) {
      onUpdateEndGoal({
        title: trimmed,
        category: category.trim() || 'Grand Quest',
        targetNote:
          targetNote.trim() ||
          'Selesaikan minimal 1 misi prioritas setiap hari tanpa putus.',
      });
    }
    setError('');
    setIsEditingGoal(false);
  };

  return (
    <section
      aria-label="Adventurer Guild Hero Banner"
      className="rpg-hero-frame overflow-hidden rounded-2xl p-5 sm:p-6"
    >
      {/* Top ornamental gold hairline */}
      <div className="rpg-gold-gradient absolute inset-x-0 top-0 h-1 opacity-90" />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
        {/* LEFT (5 Cols): Adventurer Rank Emblem, Level & Liquid Gold XP Bar */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-5 lg:border-r lg:border-[var(--border-ornate)] lg:pr-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              {/* Ornate Adventurer Emblem */}
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-amber-400/50 bg-gradient-to-br from-amber-500/25 via-amber-600/15 to-amber-900/30 text-amber-400 shadow-inner">
                <RankCrestIcon crest={rank.crest} className="h-7 w-7" />
                <span className="absolute -bottom-1.5 -right-1.5 rounded-lg border border-amber-300/60 bg-amber-600 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-50 shadow">
                  LV.{level}
                </span>
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-amber-400">
                    {rank.title}
                  </span>
                  <span className="text-[11px] font-medium text-[var(--text-muted)]">
                    • {rank.subtitle}
                  </span>
                </div>
                <h2 className="font-rpg-serif mt-1 text-xl font-bold tracking-wide text-[var(--text-primary)] sm:text-2xl">
                  Level {level} Adventurer
                </h2>
              </div>
            </div>

            {/* Total XP Medallion */}
            <div className="rpg-surface-inset rounded-xl px-3 py-2 text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Total Soul XP
              </p>
              <p
                className="font-rpg-serif text-base font-extrabold text-amber-400 sm:text-lg"
                data-testid="total-xp-value"
              >
                {totalXp} <span className="text-[11px] font-semibold">XP</span>
              </p>
            </div>
          </div>

          {/* Liquid Gold XP Progress Bar */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--text-secondary)]">
                Exp Menuju Level {level + 1}
              </span>
              <span className="font-extrabold text-amber-400">
                {currentLevelXp} / {xpForNextLevel} XP ({progressPercentage}%)
              </span>
            </div>

            <div className="h-3 w-full overflow-hidden rounded-full border border-amber-500/30 bg-black/35 p-0.5">
              <div
                role="progressbar"
                aria-valuenow={currentLevelXp}
                aria-valuemin={0}
                aria-valuemax={xpForNextLevel}
                style={{ width: `${progressPercentage}%` }}
                className="rpg-gold-gradient h-full rounded-full transition-all duration-500 ease-out"
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
              <span>Kurang {xpRemainingForNextLevel} XP lagi</span>
              <span className="text-amber-500/90">
                Gelar Berikutnya: {rank.nextTitle}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT (7 Cols): Grand Quest (End Goal), Lantern Streak & Active Chapter */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-7">
          {/* Top Row: Lantern Streak Pill + Active Chapter Day Badge */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Lantern Flame Streak */}
            <div
              className={`inline-flex items-center gap-2.5 rounded-xl border px-3.5 py-2 transition ${
                hasStrikeToday
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                  : 'border-[var(--border-ornate)] bg-[var(--bg-inset)] text-[var(--text-secondary)]'
              }`}
            >
              <IconLanternFlame
                className={`h-5 w-5 ${
                  hasStrikeToday
                    ? 'text-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.6)]'
                    : 'text-[var(--text-muted)]'
                }`}
              />
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span
                    className="font-rpg-serif text-base font-extrabold text-[var(--text-primary)]"
                    data-testid="daily-strike-count"
                  >
                    {dailyStrike} Hari
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                    Api Streak
                  </span>
                </div>
                <p className="text-[10px] text-[var(--text-muted)]">
                  {hasStrikeToday
                    ? 'Lentera hari ini sudah menyala!'
                    : 'Selesaikan 1 misi/ritual untuk menyalakan lentera'}
                </p>
              </div>
            </div>

            {/* Active Campaign Day Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {roadmap ? (
                <button
                  type="button"
                  onClick={onOpenRoadmapTab}
                  className="rpg-surface-inset inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[var(--text-primary)] transition hover:border-amber-500/50"
                >
                  <IconCompassMap className="h-4 w-4 text-amber-400" />
                  <span>
                    Babak Hari ke-{roadmap.currentDay}/{roadmap.durationDays}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenRoadmapTab}
                  className="rpg-surface-inset inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-amber-400 transition hover:border-amber-500/50"
                >
                  <IconCompassMap className="h-4 w-4" />
                  <span>Tempa Peta Kampanye (Roadmap)</span>
                </button>
              )}

              {onAdvanceDay &&
                (!roadmap ||
                  Number(roadmap.currentDay) < Number(roadmap.durationDays)) && (
                  <button
                    type="button"
                    onClick={onAdvanceDay}
                    className="rpg-btn-gold inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition"
                    title="Lanjut ke hari berikutnya (0 token)"
                  >
                    <FastForward className="h-3.5 w-3.5" />
                    <span>Hari Berikutnya</span>
                  </button>
                )}
            </div>
          </div>

          {/* Grand Quest (End Goal) Box */}
          {!isEditingGoal ? (
            <div className="rpg-surface-inset relative rounded-xl p-3.5 sm:p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-widest text-amber-400">
                      <IconSparkleRune className="h-3.5 w-3.5" />
                      Grand Quest • {endGoal?.category || 'Tujuan Utama'}
                    </span>
                    {currentRoadmapDayObj?.milestoneTitle && (
                      <span className="rounded-md border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                        Babak Saat Ini: {currentRoadmapDayObj.milestoneTitle}
                      </span>
                    )}
                  </div>
                  <h3 className="font-rpg-serif text-base font-bold leading-snug text-[var(--text-primary)] sm:text-lg">
                    {endGoal?.title}
                  </h3>
                  {endGoal?.targetNote && (
                    <p className="text-xs italic text-[var(--text-secondary)]">
                      &ldquo;{endGoal.targetNote}&rdquo;
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsEditingGoal(true)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-ornate)] bg-[var(--bg-card)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-amber-500/50 hover:text-amber-400"
                >
                  <Edit3 className="h-3 w-3" />
                  <span>Ubah</span>
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSaveGoal}
              className="rpg-surface-inset space-y-3 rounded-xl p-3.5 sm:p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
                  Ubah Sumpah Grand Quest (Tujuan Akhir)
                </span>
                {error && (
                  <span className="text-xs font-semibold text-rose-400">
                    {error}
                  </span>
                )}
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Contoh: Menguasai Full-Stack Engineering dalam 120 Hari"
                className="w-full rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] px-3 py-2 text-sm font-semibold text-[var(--text-primary)] outline-none focus:border-amber-500"
                autoFocus
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Fokus / Guild"
                  className="rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-amber-500"
                />
                <input
                  type="text"
                  value={targetNote}
                  onChange={(e) => setTargetNote(e.target.value)}
                  placeholder="Mantra / Strategi Harian"
                  className="rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-amber-500 sm:col-span-2"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingGoal(false)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-ornate)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  <X className="h-3.5 w-3.5" />
                  Batal
                </button>
                <button
                  type="submit"
                  className="rpg-btn-gold inline-flex items-center gap-1 rounded-lg px-3.5 py-1.5 text-xs font-bold"
                >
                  <Check className="h-3.5 w-3.5" />
                  Simpan Sumpah
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
