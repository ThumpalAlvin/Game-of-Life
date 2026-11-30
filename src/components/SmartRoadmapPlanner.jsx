import React, { useState, useEffect } from 'react';
import {
  Upload,
  FileText,
  Calendar,
  Clock,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  FastForward,
  Key,
  Coffee,
} from 'lucide-react';
import { extractPdfTextFromFile } from '../utils/pdfParser';
import {
  DAYS_OF_WEEK,
  DAILY_MINUTE_PRESETS,
  DURATION_DAY_PRESETS,
  estimateOptimalDuration,
  formatMinutesLabel,
  formatDurationDaysLabel,
} from '../utils/durationEstimator';
import {
  getConfiguredApiKey,
  getDefaultMilestones,
  generateRoadmapOneShot,
  distributeMilestonesAcrossDays,
} from '../utils/roadmapGenerator';
import { normalizeQuest } from '../utils/questDetails';
import {
  IconCompassMap,
  IconForgeHammer,
  IconSparkleRune,
  IconChevron,
  IconScrollBook,
} from './RpgIcons';

export default function SmartRoadmapPlanner({
  endGoal,
  currentDate,
  roadmap,
  onApplyRoadmap,
  onAdvanceDay,
  onUpdateRoadmapMilestones,
  onToggleQuestStep,
  onOpenApiKeyModal,
  apiKeyInfo,
}) {
  // Collapsible Quest Forge: collapsed by default when a roadmap already exists!
  const [showQuestForge, setShowQuestForge] = useState(!roadmap);
  const [showConfirmRegenerate, setShowConfirmRegenerate] = useState(false);

  // Setup Form State
  const [goalInput, setGoalInput] = useState(endGoal?.title || '');
  const [pdfMeta, setPdfMeta] = useState(null);
  const [isParsingPdf, setIsParsingPdf] = useState(false);
  const [activeDays, setActiveDays] = useState([1, 2, 3, 4, 5]);
  const [dailyMinutes, setDailyMinutes] = useState(60);
  const [durationDays, setDurationDays] = useState(roadmap?.durationDays || 90);
  const [estimationResult, setEstimationResult] = useState(null);

  // Manual Milestones State
  const [manualMilestones, setManualMilestones] = useState(() =>
    getDefaultMilestones(endGoal?.title || '')
  );
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');

  const [isGenerating, setIsGenerating] = useState(false);
  const [formError, setFormError] = useState('');
  const [isEditingActiveMilestones, setIsEditingActiveMilestones] =
    useState(false);

  // Multi-level Expandable Hierarchy State:
  // Milestone -> Day -> Quest Details (Objective, Key Concepts & Steps)
  const [expandedMilestones, setExpandedMilestones] = useState({});
  const [expandedDays, setExpandedDays] = useState({});
  const [expandedQuests, setExpandedQuests] = useState({});

  useEffect(() => {
    if (endGoal?.title) {
      setGoalInput(endGoal.title);
    }
  }, [endGoal?.title]);

  // Automatically expand the active milestone & currentDay when roadmap loads or day changes
  useEffect(() => {
    if (!roadmap || !Array.isArray(roadmap.milestones)) return;
    const cDay = Number(roadmap.currentDay) || 1;
    const activeMs =
      roadmap.milestones.find((m) => cDay >= m.startDay && cDay <= m.endDay) ||
      roadmap.milestones[0];

    if (activeMs) {
      setExpandedMilestones((prev) => ({ ...prev, [activeMs.id]: true }));
    }
    setExpandedDays((prev) => ({ ...prev, [cDay]: true }));
  }, [roadmap?.id, roadmap?.currentDay]);

  const toggleMilestoneExpand = (msId) => {
    setExpandedMilestones((prev) => ({ ...prev, [msId]: !prev[msId] }));
  };

  const toggleDayExpand = (dayNumber) => {
    setExpandedDays((prev) => ({ ...prev, [dayNumber]: !prev[dayNumber] }));
  };

  const toggleQuestExpand = (questId) => {
    setExpandedQuests((prev) => ({ ...prev, [questId]: !prev[questId] }));
  };

  const handleToggleDay = (dayId) => {
    setActiveDays((prev) => {
      if (prev.includes(dayId)) {
        if (prev.length === 1) return prev;
        return prev.filter((id) => id !== dayId);
      }
      return [...prev, dayId];
    });
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsingPdf(true);
    setFormError('');
    try {
      const extracted = await extractPdfTextFromFile(file);
      setPdfMeta(extracted);

      if (extracted.extractedTopics && extracted.extractedTopics.length >= 2) {
        setManualMilestones(
          getDefaultMilestones(
            goalInput,
            extracted.extractedTopics,
            extracted.extractedConcepts
          )
        );
      }
    } catch {
      setFormError('Gagal membaca file PDF. Mode Fallback Aman diaktifkan.');
    } finally {
      setIsParsingPdf(false);
    }
  };

  const handleAutoRecommendDuration = () => {
    const est = estimateOptimalDuration({
      endGoalTitle: goalInput,
      pdfText: pdfMeta?.text || '',
      pdfPageCount: pdfMeta?.pageCount || 0,
      manualMilestones,
      activeDays,
      dailyMinutes,
    });
    setDurationDays(est.recommendedDurationDays);
    setEstimationResult(est);
  };

  const handleAddManualMilestone = () => {
    const trimmed = newMilestoneTitle.trim();
    if (!trimmed) return;
    setManualMilestones((prev) => [
      ...prev,
      {
        id: `ms-${Date.now()}`,
        title: trimmed,
        description: `Fokus pencapaian terukur: ${trimmed}`,
        measurableOutcome: `Target Terukur: Selesaikan seluruh latihan & implementasi "${trimmed}".`,
      },
    ]);
    setNewMilestoneTitle('');
  };

  const handleUpdateMilestoneTitle = (id, newTitle) => {
    setManualMilestones((prev) =>
      prev.map((m) => (m.id === id ? { ...m, title: newTitle } : m))
    );
  };

  const handleRemoveManualMilestone = (id) => {
    setManualMilestones((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((m) => m.id !== id);
    });
  };

  const handleGenerateSchedule = async (e) => {
    e.preventDefault();
    const cleanGoal = goalInput.trim();
    if (!cleanGoal) {
      setFormError('Tujuan Akhir (Grand Quest) wajib diisi.');
      return;
    }
    const cleanDuration = Math.max(1, Number(durationDays) || 90);
    const cleanDailyMins = Math.max(10, Number(dailyMinutes) || 60);

    setIsGenerating(true);
    setFormError('');
    try {
      const generatedRoadmap = await generateRoadmapOneShot({
        endGoalTitle: cleanGoal,
        pdfMeta,
        manualMilestones,
        activeDays,
        dailyMinutes: cleanDailyMins,
        durationDays: cleanDuration,
        startDateISO: currentDate,
        useAiIfAvailable: true,
      });

      onApplyRoadmap(generatedRoadmap);
      setShowQuestForge(false);
      setShowConfirmRegenerate(false);
    } catch {
      setFormError('Terjadi kesalahan saat menempa jadwal. Silakan coba lagi.');
    } finally {
      setIsGenerating(false);
    }
  };

  const currentDayNum = Number(roadmap?.currentDay) || 1;
  const totalDaysNum = Number(roadmap?.durationDays) || 1;
  const currentDayObj = roadmap?.days?.find(
    (d) => Number(d.dayNumber) === currentDayNum
  );

  const handleSaveActiveMilestonesEdit = () => {
    if (!roadmap) return;
    const redistributed = distributeMilestonesAcrossDays(
      manualMilestones,
      roadmap.durationDays
    );
    onUpdateRoadmapMilestones(redistributed);
    setIsEditingActiveMilestones(false);
  };

  const activeApiKey = apiKeyInfo || getConfiguredApiKey();

  const handleToggleQuestForgeButton = () => {
    if (!roadmap) {
      setShowQuestForge((prev) => !prev);
      return;
    }
    if (showQuestForge) {
      setShowQuestForge(false);
      setShowConfirmRegenerate(false);
    } else {
      setShowConfirmRegenerate(true);
    }
  };

  return (
    <section
      aria-label="Campaign Chronicle and Quest Forge"
      className="space-y-6"
    >
      {/* Top Banner: Campaign Chronicle Overview + Collapsible Quest Forge Trigger */}
      <div className="rpg-hero-frame overflow-hidden rounded-2xl p-5 sm:p-6">
        <div className="rpg-gold-gradient absolute inset-x-0 top-0 h-1 opacity-90" />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-400/50 bg-amber-500/15 text-amber-400">
              <IconCompassMap className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-400">
                  Campaign Chronicle • Peta Perjalanan
                </span>
                {roadmap && (
                  <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-xs font-extrabold text-amber-300">
                    Hari ke-{currentDayNum} / {totalDaysNum} (
                    {formatDurationDaysLabel(totalDaysNum)})
                  </span>
                )}
              </div>
              <h2 className="font-rpg-serif mt-0.5 text-lg font-bold text-[var(--text-primary)] sm:text-2xl">
                {roadmap?.endGoalTitle ||
                  endGoal?.title ||
                  'Tempa Kronik Kampanye Baru'}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Hierarki Babak (Milestones) &rarr; Hari Belajar &rarr; Lembar Misi &rarr; Sasaran &amp; Langkah Mikro (0 Token saat menjelajahi peta)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {roadmap && currentDayNum < totalDaysNum && (
              <button
                type="button"
                onClick={onAdvanceDay}
                className="rpg-btn-gold inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
              >
                <FastForward className="h-3.5 w-3.5" />
                <span>Maju ke Hari ke-{currentDayNum + 1}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleQuestForgeButton}
              className="rpg-surface-inset inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-amber-400 transition hover:border-amber-500/60"
            >
              <IconForgeHammer className="h-4 w-4" />
              <span>
                {showQuestForge
                  ? 'Tutup Quest Forge'
                  : roadmap
                  ? 'Tempa / Atur Ulang Roadmap'
                  : 'Buka Quest Forge'}
              </span>
            </button>
          </div>
        </div>

        {/* Safe Confirmation Dialog before Opening Regenerate Forge */}
        {showConfirmRegenerate && !showQuestForge && (
          <div className="mt-4 rounded-xl border border-amber-500/50 bg-amber-500/10 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              <div className="flex-1">
                <h3 className="font-rpg-serif text-xs font-bold uppercase tracking-wider text-amber-300">
                  Konfirmasi Sebelum Menempa Ulang Kronik Kampanye
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Kamu sedang berada di{' '}
                  <strong className="text-amber-300">
                    Hari ke-{currentDayNum} dari {totalDaysNum}
                  </strong>
                  . Menempa ulang jadwal baru akan mengembalikan hari kampanye ke{' '}
                  <strong>Hari ke-1</strong>, namun{' '}
                  <strong>
                    Total Soul XP, Level, Gelar Rank, Ritual Kebiasaan, dan Api Streak kamu tetap tersimpan aman
                  </strong>
                  .
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setManualMilestones(
                        roadmap?.milestones ||
                          getDefaultMilestones(endGoal?.title)
                      );
                      setShowQuestForge(true);
                      setShowConfirmRegenerate(false);
                    }}
                    className="rpg-btn-gold rounded-xl px-3.5 py-1.5 text-xs font-bold"
                  >
                    Ya, Buka Altar Quest Forge
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowConfirmRegenerate(false)}
                    className="rounded-xl border border-[var(--border-ornate)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    Batal
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================
          COLLAPSIBLE QUEST FORGE (FORM SETUP TUJUAN, PDF, GEMINI AI & DURASI)
          ======================================================================== */}
      {showQuestForge && (
        <form
          onSubmit={handleGenerateSchedule}
          className="rpg-surface space-y-6 rounded-2xl p-5 sm:p-6"
        >
          <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-ornate)] pb-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-400">
                <IconForgeHammer className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-rpg-serif text-base font-bold text-[var(--text-primary)] sm:text-lg">
                  Altar Quest Forge — Generator Kurikulum &amp; Durasi
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  1x proses tempa menghasilkan Babak, Hari Belajar, Objective, Key Concepts &amp; 2–4 Langkah Mikro
                </p>
              </div>
            </div>

            {onOpenApiKeyModal && (
              <button
                type="button"
                onClick={onOpenApiKeyModal}
                className={`inline-flex items-center gap-1.5 self-start rounded-xl border px-3 py-2 text-xs font-bold transition sm:self-center ${
                  activeApiKey.source !== 'none'
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                }`}
              >
                <Key className="h-3.5 w-3.5" />
                <span>
                  {activeApiKey.source !== 'none'
                    ? 'Rune Gemini AI Aktif'
                    : 'Hubungkan Gemini API Key'}
                </span>
              </button>
            )}
          </div>

          {/* 1. Grand Quest & 2. PDF Scroll Upload */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-amber-400">
                  1. Sumpah Grand Quest (Tujuan Akhir){' '}
                  <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  placeholder="Contoh: Menguasai Full-Stack Web Development & Meluncurkan SaaS dalam 4 Bulan"
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] outline-none focus:border-amber-500"
                />
              </div>

              {/* 3. Hari Aktif Belajar */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-amber-400">
                    3. Hari Aktif Bertarung ({activeDays.length} Hari/Minggu)
                  </label>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Hari tidak dipilih = Sanctuary Rest Day
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {DAYS_OF_WEEK.map((day) => {
                    const isSelected = activeDays.includes(day.id);
                    return (
                      <button
                        key={day.id}
                        type="button"
                        onClick={() => handleToggleDay(day.id)}
                        className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                          isSelected
                            ? 'rpg-btn-gold'
                            : 'border border-[var(--border-ornate)] bg-[var(--bg-inset)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span>{isSelected ? '✦' : '○'}</span>
                        <span>{day.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 2. Upload Silabus PDF */}
            <div className="lg:col-span-5">
              <label className="block text-xs font-bold uppercase tracking-wider text-amber-400">
                2. Gulungan Kitab / Silabus .PDF (Opsional)
              </label>
              <label className="rpg-surface-inset mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--border-ornate)] p-4 text-center transition hover:border-amber-500/60">
                <Upload className="h-6 w-6 text-amber-400" />
                <span className="mt-1.5 text-xs font-bold text-[var(--text-primary)]">
                  {isParsingPdf
                    ? 'Membaca aksara & konsep PDF...'
                    : pdfMeta
                    ? `Ganti Kitab PDF (${pdfMeta.fileName})`
                    : 'Klik untuk Pilih Kitab .PDF'}
                </span>
                <span className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  Diekstrak langsung di perangkatmu (pdfjs-dist)
                </span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handlePdfUpload}
                  className="sr-only"
                />
              </label>

              {pdfMeta && (
                <div
                  className={`mt-2.5 rounded-xl border p-3 text-xs ${
                    pdfMeta.isEmptyOrMinimal
                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                      : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    <FileText className="h-4 w-4 shrink-0" />
                    <span className="truncate">{pdfMeta.fileName}</span>
                    <span className="ml-auto shrink-0 rounded bg-black/25 px-2 py-0.5 text-[10px]">
                      {pdfMeta.pageCount} Hal • {pdfMeta.wordCount} Kata
                    </span>
                  </div>
                  {pdfMeta.warningMessage ? (
                    <p className="mt-1.5 text-[11px] leading-relaxed">
                      ⚠️ {pdfMeta.warningMessage}
                    </p>
                  ) : (
                    <p className="mt-1 line-clamp-2 text-[11px]">
                      Rune Konsep:{' '}
                      {(pdfMeta.extractedConcepts || []).slice(0, 6).join(', ')}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 4. Durasi Harian & 5. Total Hari Kampanye */}
          <div className="rpg-surface-inset grid grid-cols-1 gap-6 rounded-xl p-4 sm:p-5 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
                <Clock className="h-3.5 w-3.5" />
                4. Fokus per Hari: {formatMinutesLabel(dailyMinutes)}
              </label>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {DAILY_MINUTE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDailyMinutes(preset)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      Number(dailyMinutes) === preset
                        ? 'rpg-btn-gold'
                        : 'border border-[var(--border-ornate)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {preset} Mnt
                  </button>
                ))}
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={10}
                    value={dailyMinutes}
                    onChange={(e) => setDailyMinutes(e.target.value)}
                    className="w-20 rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-bold text-amber-400"
                  />
                  <span className="text-xs text-[var(--text-muted)]">mnt</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
                <Calendar className="h-3.5 w-3.5" />
                5. Durasi Kampanye (Tanpa Limit):{' '}
                {formatDurationDaysLabel(durationDays)}
              </label>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {DURATION_DAY_PRESETS.map((preset) => (
                  <button
                    key={preset.days}
                    type="button"
                    onClick={() => setDurationDays(preset.days)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                      Number(durationDays) === preset.days
                        ? 'rpg-btn-gold'
                        : 'border border-[var(--border-ornate)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    value={durationDays}
                    onChange={(e) => setDurationDays(e.target.value)}
                    className="w-28 rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] px-3 py-1.5 text-sm font-bold text-amber-400"
                  />
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    Hari Total
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleAutoRecommendDuration}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/20 px-3.5 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-500/30"
                >
                  <IconSparkleRune className="h-3.5 w-3.5" />
                  Sarankan Durasi Otomatis
                </button>
              </div>

              {estimationResult && (
                <div className="mt-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs">
                  <p className="font-bold text-amber-300">
                    ✦ Rekomendasi:{' '}
                    {formatDurationDaysLabel(
                      estimationResult.recommendedDurationDays
                    )}{' '}
                    ({estimationResult.requiredActiveDays} Hari Aktif +{' '}
                    {estimationResult.estimatedRestDays} Rest Day)
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    {estimationResult.rationale}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 6. Daftar Babak / Anak Tangga */}
          <div className="rpg-surface-inset rounded-xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  6. Babak Kampanye (Milestones / Anak Tangga)
                </h4>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Bisa ditambah/diedit manual; setiap misi otomatis memiliki Objective, Key Concepts &amp; Steps.
                </p>
              </div>
              <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                {manualMilestones.length} Babak
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {manualMilestones.map((ms, index) => (
                <div key={ms.id || index} className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/15 text-xs font-bold text-amber-300">
                    {index + 1}
                  </span>
                  <input
                    type="text"
                    value={ms.title}
                    onChange={(e) =>
                      handleUpdateMilestoneTitle(ms.id, e.target.value)
                    }
                    className="flex-1 rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] outline-none focus:border-amber-500"
                  />
                  {manualMilestones.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveManualMilestone(ms.id)}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-rose-400"
                      title="Hapus babak ini"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center gap-2">
              <input
                type="text"
                value={newMilestoneTitle}
                onChange={(e) => setNewMilestoneTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddManualMilestone();
                  }
                }}
                placeholder="Ketik judul babak baru..."
                className="flex-1 rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={handleAddManualMilestone}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-500/25"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Babak
              </button>
            </div>
          </div>

          {/* Submit Row */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border-ornate)] pt-4">
            {roadmap && (
              <button
                type="button"
                onClick={() => setShowQuestForge(false)}
                className="rounded-xl border border-[var(--border-ornate)] px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
              >
                Tutup Altar Forge
              </button>
            )}
            <button
              type="submit"
              disabled={isGenerating}
              className="rpg-btn-gold inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-xs font-bold disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {isGenerating
                ? 'Menempa Kronik, Objective & Langkah Mikro...'
                : activeApiKey.source !== 'none'
                ? `Tempa Kronik ${durationDays} Hari dengan Gemini AI (One-Shot)`
                : `Tempa Kronik ${durationDays} Hari (Mode Lokal Lengkap)`}
            </button>
          </div>

          {formError && (
            <p className="text-xs font-semibold text-rose-400">{formError}</p>
          )}
        </form>
      )}

      {/* ========================================================================
          CAMPAIGN CHRONICLE HIERARCHY (Babak -> Hari -> Misi -> Objective & Steps)
          ======================================================================== */}
      {roadmap && (
        <div className="rpg-surface space-y-5 rounded-2xl p-5 sm:p-6">
          {/* Current Day Focus Banner */}
          <div className="rpg-surface-inset flex flex-col justify-between gap-3 rounded-xl p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-400">
                {currentDayObj?.isRestDay ? (
                  <Coffee className="h-5 w-5 text-emerald-400" />
                ) : (
                  <IconScrollBook className="h-5 w-5" />
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                    Posisi Saat Ini: Hari ke-{currentDayNum} dari {totalDaysNum}{' '}
                    ({currentDayObj?.dayName})
                  </span>
                  {currentDayObj?.isRestDay ? (
                    <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                      Sanctuary Rest Day (Streak Aman)
                    </span>
                  ) : (
                    <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                      Target {roadmap.dailyMinutes} Menit/Hari
                    </span>
                  )}
                </div>
                <p className="font-rpg-serif mt-1 text-sm font-bold text-[var(--text-primary)]">
                  Babak Aktif: {currentDayObj?.milestoneTitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setManualMilestones(roadmap.milestones);
                setIsEditingActiveMilestones((prev) => !prev);
              }}
              className="self-start rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-bold text-amber-400 transition hover:border-amber-500/50 sm:self-center"
            >
              {isEditingActiveMilestones
                ? 'Tutup Editor Babak'
                : 'Ubah Judul Babak'}
            </button>
          </div>

          {/* Quick Inline Milestone Title Editor */}
          {isEditingActiveMilestones && (
            <div className="rpg-surface-inset space-y-2.5 rounded-xl p-4">
              {manualMilestones.map((m, idx) => (
                <div key={m.id || idx} className="flex items-center gap-2">
                  <span className="text-xs font-bold text-amber-400">
                    Babak {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={m.title}
                    onChange={(e) =>
                      handleUpdateMilestoneTitle(m.id, e.target.value)
                    }
                    className="flex-1 rounded-lg border border-[var(--border-ornate)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                  />
                  {manualMilestones.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveManualMilestone(m.id)}
                      className="rounded p-1 text-[var(--text-muted)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={newMilestoneTitle}
                  onChange={(e) => setNewMilestoneTitle(e.target.value)}
                  placeholder="Tambah babak baru..."
                  className="flex-1 rounded-lg border border-[var(--border-ornate)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={handleAddManualMilestone}
                  className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300"
                >
                  + Tambah
                </button>
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleSaveActiveMilestonesEdit}
                  className="rpg-btn-gold rounded-lg px-3.5 py-1.5 text-xs font-bold"
                >
                  Simpan &amp; Distribusikan Rentang Hari
                </button>
              </div>
            </div>
          )}

          {/* LEVEL 1: CHAPTERS / MILESTONES TIMELINE */}
          <ol className="space-y-4">
            {roadmap.milestones.map((ms) => {
              const isCurrentMs =
                currentDayNum >= ms.startDay && currentDayNum <= ms.endDay;
              const isPastMs = currentDayNum > ms.endDay;
              const isMsExpanded = Boolean(expandedMilestones[ms.id]);
              const milestoneDays = (roadmap.days || []).filter(
                (d) => d.dayNumber >= ms.startDay && d.dayNumber <= ms.endDay
              );
              const activeStudyDaysCount = milestoneDays.filter(
                (d) => !d.isRestDay
              ).length;

              return (
                <li
                  key={ms.id}
                  className={`overflow-hidden rounded-2xl border transition ${
                    isCurrentMs
                      ? 'border-amber-500/60 bg-[var(--bg-inset)] shadow-[0_0_20px_rgba(245,158,11,0.12)]'
                      : isPastMs
                      ? 'border-emerald-500/40 bg-emerald-500/5'
                      : 'border-[var(--border-ornate)] bg-[var(--bg-inset)]'
                  }`}
                >
                  {/* Milestone Header */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleMilestoneExpand(ms.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleMilestoneExpand(ms.id);
                      }
                    }}
                    className="flex cursor-pointer flex-col justify-between gap-3 p-4 transition hover:bg-amber-500/5 sm:flex-row sm:items-center sm:p-5"
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        className={`font-rpg-serif mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border text-xs font-extrabold ${
                          isPastMs
                            ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                            : isCurrentMs
                            ? 'border-amber-300 bg-amber-500 text-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.5)]'
                            : 'border-amber-500/35 bg-[var(--bg-card)] text-amber-400'
                        }`}
                      >
                        {isPastMs ? '✓' : ms.order}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-rpg-serif text-sm font-bold text-[var(--text-primary)] sm:text-base">
                            Babak {ms.order}: {ms.title}
                          </h4>
                          {isCurrentMs && (
                            <span className="rounded-md border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-amber-300">
                              Babak Aktif
                            </span>
                          )}
                          <span className="rounded-md border border-[var(--border-ornate)] bg-[var(--bg-card)] px-2 py-0.5 text-[11px] font-bold text-[var(--text-secondary)]">
                            Hari {ms.startDay}–{ms.endDay} ({activeStudyDaysCount}{' '}
                            Hari Aktif)
                          </span>
                        </div>
                        {ms.measurableOutcome && (
                          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                            <strong className="text-amber-400">
                              Sasaran Babak:
                            </strong>{' '}
                            {ms.measurableOutcome}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                      <span className="rounded-lg border border-[var(--border-ornate)] bg-[var(--bg-card)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                        {isMsExpanded
                          ? 'Lipat Babak'
                          : `Buka ${milestoneDays.length} Hari`}
                      </span>
                      <IconChevron
                        className="h-4 w-4 text-amber-400"
                        expanded={isMsExpanded}
                      />
                    </div>
                  </div>

                  {/* LEVEL 2: DAYS IN THIS CHAPTER */}
                  {isMsExpanded && (
                    <div className="space-y-2.5 border-t border-[var(--border-ornate)] bg-[var(--bg-card)]/60 p-4">
                      {milestoneDays.map((dayObj) => {
                        const isDayExpanded = Boolean(
                          expandedDays[dayObj.dayNumber]
                        );
                        const isToday =
                          Number(dayObj.dayNumber) === currentDayNum;
                        const dayQuests = (dayObj.quests || []).map((q) =>
                          normalizeQuest(q)
                        );
                        const doneQuestsCount = dayQuests.filter(
                          (q) => q.completed
                        ).length;

                        return (
                          <div
                            key={dayObj.dayNumber}
                            className={`rounded-xl border transition ${
                              isToday
                                ? 'border-amber-500/60 bg-[var(--bg-inset)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-inset)]/70'
                            }`}
                          >
                            {/* Day Header */}
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={() => toggleDayExpand(dayObj.dayNumber)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  toggleDayExpand(dayObj.dayNumber);
                                }
                              }}
                              className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-amber-500/5"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`rounded-lg px-2.5 py-0.5 text-xs font-bold ${
                                    isToday
                                      ? 'rpg-btn-gold'
                                      : 'border border-[var(--border-ornate)] bg-[var(--bg-card)] text-[var(--text-primary)]'
                                  }`}
                                >
                                  Hari ke-{dayObj.dayNumber} ({dayObj.dayName})
                                </span>

                                {isToday && (
                                  <span className="rounded-md border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-amber-300">
                                    Hari Ini
                                  </span>
                                )}

                                {dayObj.isRestDay ? (
                                  <span className="text-xs font-semibold text-emerald-400">
                                    • Sanctuary Rest Day
                                  </span>
                                ) : (
                                  <span className="text-xs text-[var(--text-muted)]">
                                    • {dayObj.targetMinutes} Menit •{' '}
                                    {dayQuests.length} Misi
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                                <span>
                                  {doneQuestsCount}/{dayQuests.length} Selesai
                                </span>
                                <IconChevron
                                  className="h-4 w-4 text-amber-400"
                                  expanded={isDayExpanded}
                                />
                              </div>
                            </div>

                            {/* LEVEL 3: QUESTS OF THAT DAY */}
                            {isDayExpanded && (
                              <div className="space-y-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-card)]/80 p-3.5">
                                {dayQuests.map((q) => {
                                  const isQExpanded =
                                    expandedQuests[q.id] !== undefined
                                      ? Boolean(expandedQuests[q.id])
                                      : true;
                                  const qSteps = Array.isArray(q.steps)
                                    ? q.steps
                                    : [];
                                  const qStepsDone = qSteps.filter(
                                    (s) => s.completed
                                  ).length;

                                  return (
                                    <div
                                      key={q.id}
                                      className="rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-inset)] p-3.5"
                                    >
                                      <div
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => toggleQuestExpand(q.id)}
                                        onKeyDown={(e) => {
                                          if (
                                            e.key === 'Enter' ||
                                            e.key === ' '
                                          ) {
                                            e.preventDefault();
                                            toggleQuestExpand(q.id);
                                          }
                                        }}
                                        className="flex cursor-pointer items-start justify-between gap-2"
                                      >
                                        <div>
                                          <p className="text-xs font-bold text-[var(--text-primary)] sm:text-sm">
                                            {q.completed ? '✓ ' : '✦ '}
                                            {q.title}
                                          </p>
                                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                                            <span>{q.estimatedMinutes} mnt</span>
                                            <span>•</span>
                                            <span className="font-bold text-amber-400">
                                              +{q.xp} XP
                                            </span>
                                            {qSteps.length > 0 && (
                                              <>
                                                <span>•</span>
                                                <span>
                                                  {qStepsDone}/{qSteps.length}{' '}
                                                  Langkah
                                                </span>
                                              </>
                                            )}
                                          </div>
                                        </div>

                                        <IconChevron
                                          className="h-4 w-4 text-amber-400"
                                          expanded={isQExpanded}
                                        />
                                      </div>

                                      {/* LEVEL 4: OBJECTIVE, KEY CONCEPTS & STEP TIMELINE */}
                                      {isQExpanded && (
                                        <div className="mt-3 space-y-3 border-t border-[var(--border-subtle)] pt-3">
                                          <div className="rounded-lg border-l-2 border-l-amber-500 bg-[var(--bg-card)] p-2.5 text-xs">
                                            <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">
                                              Quest Objective:
                                            </p>
                                            <p className="mt-0.5 text-[var(--text-secondary)]">
                                              {q.objective}
                                            </p>
                                          </div>

                                          {Array.isArray(q.keyConcepts) &&
                                            q.keyConcepts.length > 0 && (
                                              <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                                  Rune Topik:
                                                </span>
                                                {q.keyConcepts.map(
                                                  (kc, kIdx) => (
                                                    <span
                                                      key={kIdx}
                                                      className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300"
                                                    >
                                                      {kc}
                                                    </span>
                                                  )
                                                )}
                                              </div>
                                            )}

                                          {qSteps.length > 0 && (
                                            <ol className="relative ml-2 space-y-1.5 border-l-2 border-amber-500/25 pl-3.5">
                                              {qSteps.map((st, stIdx) => (
                                                <li
                                                  key={st.id || stIdx}
                                                  className={`flex items-start gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                                                    st.completed
                                                      ? 'border-emerald-500/30 bg-emerald-500/10 text-[var(--text-muted)] line-through'
                                                      : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)]'
                                                  }`}
                                                >
                                                  <input
                                                    type="checkbox"
                                                    checked={Boolean(
                                                      st.completed
                                                    )}
                                                    onChange={() =>
                                                      onToggleQuestStep &&
                                                      onToggleQuestStep(
                                                        q.id,
                                                        st.id,
                                                        dayObj.dayNumber
                                                      )
                                                    }
                                                    className="mt-0.5 h-3.5 w-3.5 cursor-pointer accent-amber-500"
                                                  />
                                                  <span className="flex-1">
                                                    <strong className="text-amber-400">
                                                      Langkah {stIdx + 1}:
                                                    </strong>{' '}
                                                    {st.text}
                                                  </span>
                                                </li>
                                              ))}
                                            </ol>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}
