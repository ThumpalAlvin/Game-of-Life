import React, { useState } from 'react';
import {
  Check,
  Trash2,
  Clock,
  Coffee,
  FastForward,
  Plus,
  X,
} from 'lucide-react';
import { normalizeQuest } from '../utils/questDetails';
import {
  IconCrossedSwords,
  IconScrollBook,
  IconSparkleRune,
  IconChevron,
} from './RpgIcons';

export default function DailyQuestsSection({
  quests,
  onToggleQuest,
  onToggleQuestStep,
  onAddQuest,
  onDeleteQuest,
  roadmap = null,
  onAdvanceDay = null,
  onOpenRoadmapTab = null,
}) {
  // Expand the first incomplete quest by default so the journal feels alive but uncluttered
  const [expandedQuestIds, setExpandedQuestIds] = useState(() => {
    const firstActive = quests?.find((q) => !q.completed) || quests?.[0];
    return firstActive ? { [firstActive.id]: true } : {};
  });

  // Add manual quest form state
  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState('');
  const [objective, setObjective] = useState('');
  const [stepsText, setStepsText] = useState('');
  const [conceptsText, setConceptsText] = useState('');
  const [xp, setXp] = useState(35);
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);
  const [category, setCategory] = useState('Intelligence');

  const toggleExpandQuest = (questId) => {
    setExpandedQuestIds((prev) => ({
      ...prev,
      [questId]: !prev[questId],
    }));
  };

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

    const customSteps = stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const customConcepts = conceptsText
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    onAddQuest({
      title: title.trim(),
      objective: objective.trim(),
      steps: customSteps,
      keyConcepts: customConcepts,
      xp: Math.max(5, Number(xp) || 35),
      estimatedMinutes: Math.max(5, Number(estimatedMinutes) || 30),
      category,
    });

    setTitle('');
    setObjective('');
    setStepsText('');
    setConceptsText('');
    setShowAddModal(false);
  };

  return (
    <section
      aria-label="Daily Quests Journal"
      className="rpg-surface rounded-2xl p-5 sm:p-6"
    >
      {/* Journal Section Header */}
      <div className="flex flex-col gap-3 border-b border-[var(--border-ornate)] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-400">
            <IconCrossedSwords className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-rpg-serif text-lg font-bold text-[var(--text-primary)] sm:text-xl">
                Lembar Misi Harian
              </h2>
              <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-xs font-extrabold text-amber-400">
                {completedCount}/{totalCount} Selesai
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              {currentRoadmapDay
                ? `Hari ke-${currentDayNum} (${currentRoadmapDay.dayName}) • ${totalEstimatedMinutes} mnt • +${totalEarnedToday}/${totalAvailableXp} XP`
                : `Total durasi ${totalEstimatedMinutes} menit • +${totalEarnedToday}/${totalAvailableXp} XP hari ini`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddModal((prev) => !prev)}
            className="rpg-surface-inset inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[var(--text-primary)] transition hover:border-amber-500/50 hover:text-amber-400"
          >
            {showAddModal ? (
              <X className="h-3.5 w-3.5" />
            ) : (
              <Plus className="h-3.5 w-3.5 text-amber-400" />
            )}
            <span>{showAddModal ? 'Tutup' : 'Tulis Misi'}</span>
          </button>
        </div>
      </div>

      {/* Inline Add Manual Quest Form */}
      {showAddModal && (
        <form
          onSubmit={handleCreateQuest}
          className="rpg-surface-inset mt-4 space-y-3.5 rounded-xl p-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-rpg-serif text-xs font-bold uppercase tracking-wider text-amber-400">
              Tulis Kontrak Misi Baru
            </h3>
            <span className="text-[11px] text-[var(--text-muted)]">
              Objective &amp; Steps otomatis dibuat jika dikosongkan
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Judul Misi <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Implementasi Autentikasi JWT & Middleware"
                className="mt-1 w-full rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-amber-500"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Sasaran &amp; Target Output (Objective)
              </label>
              <input
                type="text"
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                placeholder="Opsional (otomatis dibuat jika kosong)"
                className="mt-1 w-full rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Langkah Kerja Mikro / Steps (1 baris = 1 langkah)
              </label>
              <textarea
                rows={2}
                value={stepsText}
                onChange={(e) => setStepsText(e.target.value)}
                placeholder={
                  'Buat endpoint login\nVerifikasi token di middleware\nUji dengan 2 skenario request'
                }
                className="mt-1 w-full rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Rune / Key Concepts (Pisahkan dengan koma)
              </label>
              <input
                type="text"
                value={conceptsText}
                onChange={(e) => setConceptsText(e.target.value)}
                placeholder="Contoh: JWT, Middleware, REST Security"
                className="mt-1 w-full rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-amber-500"
              />
              <div className="mt-2 grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-[var(--text-muted)]">
                    Durasi (Mnt)
                  </label>
                  <input
                    type="number"
                    min={5}
                    value={estimatedMinutes}
                    onChange={(e) => setEstimatedMinutes(e.target.value)}
                    className="mt-0.5 w-full rounded-lg border border-[var(--border-ornate)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-[var(--text-muted)]">
                    Hadiah XP
                  </label>
                  <input
                    type="number"
                    min={5}
                    value={xp}
                    onChange={(e) => setXp(e.target.value)}
                    className="mt-0.5 w-full rounded-lg border border-[var(--border-ornate)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-bold text-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-[var(--text-muted)]">
                    Atribut
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-0.5 w-full rounded-lg border border-[var(--border-ornate)] bg-[var(--bg-card)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                  >
                    <option value="Intelligence">Intelligence</option>
                    <option value="Discipline">Discipline</option>
                    <option value="Wisdom">Wisdom</option>
                    <option value="Vitality">Vitality</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="rounded-xl border border-[var(--border-ornate)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rpg-btn-gold rounded-xl px-4 py-1.5 text-xs font-bold"
            >
              Segel &amp; Tambahkan Misi
            </button>
          </div>
        </form>
      )}

      {/* Rest / Recovery Day Sanctuary Banner */}
      {isRestDay && (
        <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Coffee className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <p className="font-rpg-serif text-xs font-bold text-emerald-300 sm:text-sm">
                Sanctuary Rest Day — Lentera Streak Kamu Terlindungi
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Hari ini adalah jadwal pemulihan. Kamu bisa mengambil misi ringan opsional di bawah atau langsung beranjak ke hari berikutnya tanpa kehilangan streak.
              </p>
            </div>
          </div>

          {onAdvanceDay && currentDayNum < totalDaysNum && (
            <button
              type="button"
              onClick={onAdvanceDay}
              className="rpg-btn-gold inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl px-3.5 py-2 text-xs font-bold sm:self-center"
            >
              <FastForward className="h-3.5 w-3.5" />
              Lanjut ke Hari ke-{currentDayNum + 1}
            </button>
          )}
        </div>
      )}

      {/* Clean Quest Scroll Cards */}
      {quests.length === 0 ? (
        <div className="rpg-surface-inset my-6 rounded-xl border-dashed p-8 text-center">
          <IconScrollBook className="mx-auto h-8 w-8 text-amber-400/70" />
          <p className="font-rpg-serif mt-2 text-sm font-bold text-[var(--text-primary)]">
            Lembar Misi Hari Ini Masih Kosong
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Klik tombol <strong>Tulis Misi</strong> di atas atau buka tab <strong>Peta Kampanye (Roadmap)</strong> untuk menempa jadwal harianmu.
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {quests.map((rawQuest) => {
            const quest = normalizeQuest(rawQuest);
            const isExpanded = Boolean(expandedQuestIds[quest.id]);
            const steps = Array.isArray(quest.steps) ? quest.steps : [];
            const completedStepsCount = steps.filter((s) => s.completed).length;
            const keyConcepts = Array.isArray(quest.keyConcepts)
              ? quest.keyConcepts
              : [];

            return (
              <li
                key={quest.id}
                className={`overflow-hidden rounded-xl border transition-all duration-200 ${
                  quest.completed
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-[var(--border-ornate)] bg-[var(--bg-inset)] hover:border-amber-500/50'
                }`}
              >
                {/* Compact Quest Scroll Header */}
                <div className="flex items-start justify-between gap-3 p-3.5 sm:p-4">
                  <div className="flex flex-1 items-start gap-3">
                    {/* Wax Seal / Golden Crest Checkbox */}
                    <button
                      type="button"
                      onClick={() => onToggleQuest(quest.id)}
                      aria-label={`Tandai misi ${quest.title} selesai`}
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-all ${
                        quest.completed
                          ? 'border-emerald-400 bg-emerald-500 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.45)]'
                          : 'border-amber-500/45 bg-[var(--bg-card)] text-transparent hover:border-amber-400'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </button>

                    {/* Clickable Quest Title & Compact Meta */}
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => toggleExpandQuest(quest.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleExpandQuest(quest.id);
                        }
                      }}
                      className="flex-1 cursor-pointer select-none"
                    >
                      <p
                        className={`text-sm font-bold leading-snug transition-colors sm:text-[15px] ${
                          quest.completed
                            ? 'text-[var(--text-muted)] line-through decoration-emerald-500/70'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {quest.title}
                      </p>

                      {/* Clean single-line metadata without badge clutter */}
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                        {quest.category && (
                          <span className="font-semibold text-amber-400/90">
                            {quest.category}
                          </span>
                        )}
                        {quest.estimatedMinutes && (
                          <>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {quest.estimatedMinutes} mnt
                            </span>
                          </>
                        )}
                        {steps.length > 0 && (
                          <>
                            <span>•</span>
                            <span
                              className={`font-semibold ${
                                completedStepsCount === steps.length
                                  ? 'text-emerald-400'
                                  : 'text-[var(--text-secondary)]'
                              }`}
                            >
                              {completedStepsCount}/{steps.length} Langkah
                            </span>
                          </>
                        )}
                        {quest.isOptional && (
                          <>
                            <span>•</span>
                            <span className="text-emerald-400">Opsional</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Golden +XP Pill, Chevron & Delete */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-extrabold ${
                        quest.completed
                          ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                          : 'border-amber-500/35 bg-amber-500/15 text-amber-400'
                      }`}
                    >
                      +{quest.xp} XP
                    </span>

                    <button
                      type="button"
                      onClick={() => toggleExpandQuest(quest.id)}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 text-[var(--text-secondary)] transition hover:border-amber-500/40 hover:text-amber-400"
                      title={
                        isExpanded ? 'Lipat gulungan misi' : 'Buka rincian misi'
                      }
                    >
                      <IconChevron
                        className="h-4 w-4"
                        expanded={isExpanded}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteQuest(quest.id)}
                      title="Hapus misi ini"
                      className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Expanded Quest Scroll Details: Objective Quote, Rune Key Concepts & Vertical Step Timeline */}
                {isExpanded && (
                  <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-card)]/75 px-4 py-4 sm:px-5">
                    {/* 1. Quest Objective Box */}
                    <div className="rounded-xl border-l-2 border-l-amber-500 bg-[var(--bg-inset)] p-3">
                      <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-amber-400">
                        <IconSparkleRune className="h-3.5 w-3.5" />
                        Sasaran Sesi (Quest Objective)
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {quest.objective}
                      </p>
                    </div>

                    {/* 2. Key Concepts Rune Pills */}
                    {keyConcepts.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          Rune Topik:
                        </span>
                        {keyConcepts.map((concept, idx) => (
                          <span
                            key={`${quest.id}-kc-${idx}`}
                            className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300"
                          >
                            {concept}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* 3. Connected Vertical Step Timeline */}
                    {steps.length > 0 && (
                      <div className="mt-4">
                        <div className="mb-2.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          <span>Urutan Langkah Kerja (Micro-Steps)</span>
                          <span className="text-amber-400">
                            {completedStepsCount}/{steps.length} Selesai
                          </span>
                        </div>

                        <ol className="relative ml-2.5 space-y-2 border-l-2 border-amber-500/25 pl-4">
                          {steps.map((step, sIdx) => {
                            const isStepDone = Boolean(step.completed);
                            return (
                              <li
                                key={step.id || sIdx}
                                className="relative"
                              >
                                {/* Timeline Node */}
                                <button
                                  type="button"
                                  onClick={() =>
                                    onToggleQuestStep &&
                                    onToggleQuestStep(quest.id, step.id)
                                  }
                                  className={`absolute -left-[25px] top-1.5 flex h-4 w-4 items-center justify-center rounded-full border text-[9px] font-extrabold transition ${
                                    isStepDone
                                      ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                                      : 'border-amber-500/50 bg-[var(--bg-card)] text-amber-400 hover:border-amber-300'
                                  }`}
                                  aria-label={`Langkah ${sIdx + 1}`}
                                >
                                  {isStepDone ? '✓' : sIdx + 1}
                                </button>

                                <label
                                  className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2 text-xs transition ${
                                    isStepDone
                                      ? 'border-emerald-500/30 bg-emerald-500/10 text-[var(--text-muted)] line-through'
                                      : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] hover:border-amber-500/40'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isStepDone}
                                    onChange={() =>
                                      onToggleQuestStep &&
                                      onToggleQuestStep(quest.id, step.id)
                                    }
                                    className="mt-0.5 h-3.5 w-3.5 cursor-pointer accent-amber-500"
                                  />
                                  <span className="flex-1 select-none leading-relaxed">
                                    {step.text}
                                  </span>
                                </label>
                              </li>
                            );
                          })}
                        </ol>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
