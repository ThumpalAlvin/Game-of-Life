import React, { useState } from 'react';
import {
  CheckSquare,
  Square,
  Zap,
  Trash2,
  Award,
  Clock,
  Coffee,
  FastForward,
  Plus,
  Target,
  X,
  Map,
  ChevronDown,
  ChevronUp,
  ListChecks,
  Tag,
} from 'lucide-react';
import { normalizeQuest } from '../utils/questDetails';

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
  onToggleQuestStep,
  onAddQuest,
  onDeleteQuest,
  roadmap = null,
  onAdvanceDay = null,
  onOpenRoadmapTab = null,
}) {
  // Track which quest cards are expanded to show objective, keyConcepts & steps
  const [expandedQuestIds, setExpandedQuestIds] = useState(() => {
    const firstId = quests?.[0]?.id;
    return firstId ? { [firstId]: true } : {};
  });

  // Add manual quest form state
  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState('');
  const [objective, setObjective] = useState('');
  const [stepsText, setStepsText] = useState('');
  const [conceptsText, setConceptsText] = useState('');
  const [xp, setXp] = useState(30);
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
      xp: Math.max(5, Number(xp) || 30),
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
              ? `Fokus Hari ke-${currentDayNum} (${currentRoadmapDay.dayName}): ${currentRoadmapDay.milestoneTitle} • Klik kartu misi untuk membuka rincian Objective & Steps.`
              : 'Klik pada kartu misi untuk melihat rincian Objective, Key Concepts, dan mencentang langkah kerja mikro (Steps).'}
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
              title="Pindah ke jadwal hari berikutnya (0 token)"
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
            ➕ Tambah Misi Harian Baru (Otomatis Membuat Objective &amp; Steps Jika Dikosongkan)
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Judul Misi Harian <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Implementasi Autentikasi JWT & Middleware"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Objective (Tujuan &amp; Target Output Nyata)
              </label>
              <input
                type="text"
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                placeholder="Opsional (otomatis dibuat jika kosong)"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Langkah Kerja Mikro / Steps (1 baris = 1 langkah, opsional)
              </label>
              <textarea
                rows={2}
                value={stepsText}
                onChange={(e) => setStepsText(e.target.value)}
                placeholder={'Buat endpoint login\nVerifikasi token di middleware\nUji dengan 2 skenario request'}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Key Concepts (Pisahkan dengan koma, opsional)
              </label>
              <input
                type="text"
                value={conceptsText}
                onChange={(e) => setConceptsText(e.target.value)}
                placeholder="Contoh: JWT, Middleware, REST Security"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500"
              />
              <div className="mt-2 grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">Menit</label>
                  <input
                    type="number"
                    min={5}
                    value={estimatedMinutes}
                    onChange={(e) => setEstimatedMinutes(e.target.value)}
                    className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">XP</label>
                  <input
                    type="number"
                    min={5}
                    value={xp}
                    onChange={(e) => setXp(e.target.value)}
                    className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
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

      {/* Expandable Quests List */}
      {quests.length === 0 ? (
        <div className="my-8 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center">
          <p className="text-sm font-medium text-slate-600">
            Belum ada misi harian di daftar ini.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Klik tombol <strong>Tambah Misi</strong> di atas atau buka menu <strong>Smart Roadmap &amp; Planner</strong> di Navbar untuk men-generate kurikulum harian.
          </p>
        </div>
      ) : (
        <ul className="mt-5 space-y-3.5">
          {quests.map((rawQuest) => {
            const quest = normalizeQuest(rawQuest);
            const isExpanded = Boolean(expandedQuestIds[quest.id]);
            const badgeStyle =
              CATEGORY_STYLES[quest.category] ||
              'bg-slate-100 text-slate-700 ring-slate-200';
            const steps = Array.isArray(quest.steps) ? quest.steps : [];
            const completedStepsCount = steps.filter((s) => s.completed).length;
            const keyConcepts = Array.isArray(quest.keyConcepts)
              ? quest.keyConcepts
              : [];

            return (
              <li
                key={quest.id}
                className={`rounded-xl border transition-all duration-200 ${
                  quest.completed
                    ? 'border-emerald-200/90 bg-emerald-50/30'
                    : quest.isOptional
                    ? 'border-sky-200/90 bg-sky-50/20'
                    : 'border-slate-200/90 bg-white hover:border-indigo-200'
                }`}
              >
                {/* Top Row of Quest Card */}
                <div className="flex items-start justify-between gap-3 p-4">
                  <div className="flex flex-1 items-start gap-3.5">
                    {/* Main Quest Completion Checkbox */}
                    <button
                      type="button"
                      onClick={() => onToggleQuest(quest.id)}
                      aria-label={`Tandai misi ${quest.title} selesai`}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition-colors ${
                        quest.completed
                          ? 'text-emerald-600'
                          : 'text-slate-400 hover:text-indigo-600'
                      }`}
                    >
                      {quest.completed ? (
                        <CheckSquare className="h-5 w-5 fill-emerald-600 text-white" />
                      ) : (
                        <Square className="h-5 w-5" />
                      )}
                    </button>

                    {/* Clickable Area to Expand / Collapse Details */}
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
                        className={`text-sm font-bold leading-snug transition-colors sm:text-base ${
                          quest.completed
                            ? 'text-slate-500 line-through decoration-emerald-500/70'
                            : 'text-slate-900'
                        }`}
                      >
                        {quest.title}
                      </p>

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
                        {steps.length > 0 && (
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                              completedStepsCount === steps.length
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-indigo-50 text-indigo-700'
                            }`}
                          >
                            <ListChecks className="h-3 w-3" />
                            Steps: {completedStepsCount}/{steps.length}
                          </span>
                        )}
                        {quest.isOptional && (
                          <span className="inline-flex items-center rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
                            Opsional (Rest Day)
                          </span>
                        )}
                        {quest.completed && (
                          <span className="text-[11px] font-semibold text-emerald-700">
                            ✓ Misi Selesai (+{quest.xp} XP)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Controls: XP Badge, Expand Toggle, Delete */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold ${
                        quest.completed
                          ? 'bg-emerald-100/80 text-emerald-800'
                          : 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100'
                      }`}
                    >
                      <Zap className="h-3.5 w-3.5" />+{quest.xp} XP
                    </span>

                    <button
                      type="button"
                      onClick={() => toggleExpandQuest(quest.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
                      title={isExpanded ? 'Tutup rincian misi' : 'Buka rincian misi'}
                    >
                      <span className="hidden sm:inline">
                        {isExpanded ? 'Tutup' : 'Detail'}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteQuest(quest.id)}
                      title="Hapus misi ini"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Expandable Detail Panel (Objective, Key Concepts & Micro Steps Checklist) */}
                {isExpanded && (
                  <div className="border-t border-slate-200/70 bg-slate-50/70 px-4 py-3.5 sm:px-5">
                    {/* 1. Objective */}
                    <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                        <Target className="h-3.5 w-3.5" />
                        Objective &amp; Target Output Sesi Ini
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-700">
                        {quest.objective}
                      </p>
                    </div>

                    {/* 2. Key Concepts */}
                    {keyConcepts.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                          <Tag className="h-3 w-3 text-indigo-600" />
                          Key Concepts:
                        </span>
                        {keyConcepts.map((concept, idx) => (
                          <span
                            key={`${quest.id}-kc-${idx}`}
                            className="rounded-md border border-indigo-200/80 bg-indigo-50/80 px-2 py-0.5 text-[11px] font-semibold text-indigo-800"
                          >
                            {concept}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* 3. Actionable Micro Steps Checklist */}
                    {steps.length > 0 && (
                      <div className="mt-3">
                        <p className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-600">
                          <span>Langkah Kerja Mikro (Sub-Tasks Checklist)</span>
                          <span>
                            {completedStepsCount} / {steps.length} Selesai
                          </span>
                        </p>
                        <ul className="space-y-1.5">
                          {steps.map((step, sIdx) => (
                            <li
                              key={step.id || sIdx}
                              className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 text-xs transition ${
                                step.completed
                                  ? 'border-emerald-200 bg-emerald-50/60 text-slate-500 line-through'
                                  : 'border-slate-200 bg-white text-slate-800 hover:border-indigo-200'
                              }`}
                            >
                              <input
                                id={`step-${quest.id}-${step.id}`}
                                type="checkbox"
                                checked={Boolean(step.completed)}
                                onChange={() =>
                                  onToggleQuestStep &&
                                  onToggleQuestStep(quest.id, step.id)
                                }
                                className="mt-0.5 h-4 w-4 cursor-pointer rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                              />
                              <label
                                htmlFor={`step-${quest.id}-${step.id}`}
                                className="flex-1 cursor-pointer select-none leading-relaxed"
                              >
                                <strong className="font-semibold text-slate-600">
                                  Langkah {sIdx + 1}:
                                </strong>{' '}
                                {step.text}
                              </label>
                            </li>
                          ))}
                        </ul>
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
