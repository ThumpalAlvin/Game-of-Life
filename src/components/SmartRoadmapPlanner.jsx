import React, { useState, useEffect } from 'react';
import {
  Map,
  Upload,
  FileText,
  Calendar,
  Clock,
  Sparkles,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  FastForward,
  RefreshCw,
  Key,
  Coffee,
  ChevronRight,
  Layers,
  ShieldCheck,
  Target,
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

export default function SmartRoadmapPlanner({
  endGoal,
  currentDate,
  roadmap,
  onApplyRoadmap,
  onAdvanceDay,
  onUpdateRoadmapMilestones,
  onOpenApiKeyModal,
  apiKeyInfo,
}) {
  const [isConfiguring, setIsConfiguring] = useState(!roadmap);
  const [showConfirmRegenerate, setShowConfirmRegenerate] = useState(false);

  // Setup Form State (defaults to 90 days / 3 months for long-term planning, no upper limit!)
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
  const [isEditingActiveMilestones, setIsEditingActiveMilestones] = useState(false);
  const [previewDayNumber, setPreviewDayNumber] = useState(
    () => (Number(roadmap?.currentDay) || 1) + 1
  );

  useEffect(() => {
    if (endGoal?.title) {
      setGoalInput(endGoal.title);
    }
  }, [endGoal?.title]);

  useEffect(() => {
    if (roadmap?.currentDay) {
      setPreviewDayNumber(
        Math.min(roadmap.durationDays, Number(roadmap.currentDay) + 1)
      );
    }
  }, [roadmap?.currentDay, roadmap?.durationDays]);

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
          getDefaultMilestones(goalInput, extracted.extractedTopics)
        );
      }
    } catch (err) {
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
      setFormError('Tujuan Akhir (End Goal) wajib diisi.');
      return;
    }
    // No upper limit on durationDays! Supports 90, 150, 365, 1000+ days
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
      setIsConfiguring(false);
      setShowConfirmRegenerate(false);
    } catch (err) {
      setFormError('Terjadi kesalahan saat membuat jadwal. Silakan coba lagi.');
    } finally {
      setIsGenerating(false);
    }
  };

  const currentDayNum = Number(roadmap?.currentDay) || 1;
  const totalDaysNum = Number(roadmap?.durationDays) || 1;
  const currentDayObj = roadmap?.days?.find(
    (d) => Number(d.dayNumber) === currentDayNum
  );
  const inspectedDayObj = roadmap?.days?.find(
    (d) => Number(d.dayNumber) === Number(previewDayNumber)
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

  return (
    <section
      aria-label="Smart Roadmap, Time and Duration Planner"
      className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7"
    >
      {/* Top Section Header */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-sm">
            <Map className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                Smart Roadmap, Time &amp; Duration Planner
              </h2>
              {roadmap && (
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200/70">
                  Hari ke-{currentDayNum} / {totalDaysNum} ({formatDurationDaysLabel(totalDaysNum)})
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Kurikulum AI jangka panjang (3–5+ bulan / bebas tanpa limit) dengan langkah konkret &amp; indikator terukur
            </p>
          </div>
        </div>

        {/* Action Buttons when Roadmap exists */}
        {roadmap && !isConfiguring && (
          <div className="flex flex-wrap items-center gap-2">
            {currentDayNum < totalDaysNum && (
              <button
                type="button"
                onClick={onAdvanceDay}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
              >
                <FastForward className="h-3.5 w-3.5" />
                Maju ke Hari ke-{currentDayNum + 1}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowConfirmRegenerate(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Setup / Buat Ulang Jadwal
            </button>
          </div>
        )}
      </div>

      {/* Safe Confirmation Dialog before Resetting / Regenerating an Active Roadmap */}
      {showConfirmRegenerate && (
        <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50/90 p-4 text-amber-950">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div className="flex-1">
              <h3 className="text-xs font-bold uppercase tracking-wide text-amber-900">
                Konfirmasi Aman Sebelum Reset / Generate Ulang
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-amber-800">
                Kamu sedang berada di <strong>Hari ke-{currentDayNum} dari {totalDaysNum}</strong> pada Roadmap aktif.
                Membuat ulang jadwal akan mereset urutan hari kembali ke <strong>Hari ke-1</strong> (Total XP, Level, Kebiasaan Baik, dan Daily Strike kamu tetap tersimpan aman).
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setManualMilestones(
                      roadmap?.milestones || getDefaultMilestones(endGoal?.title)
                    );
                    setIsConfiguring(true);
                    setShowConfirmRegenerate(false);
                  }}
                  className="rounded-lg bg-amber-700 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-amber-800"
                >
                  Ya, Buka Form Setup &amp; Buat Ulang
                </button>
                <button
                  type="button"
                  onClick={() => setShowConfirmRegenerate(false)}
                  className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================
          MODE A: ACTIVE ROADMAP VIEW (Milestones, Measurable KPIs, Day Inspector)
          ======================================================================== */}
      {roadmap && !isConfiguring && (
        <div className="mt-5 space-y-6">
          {/* Active Day Status Banner */}
          <div
            className={`flex flex-col justify-between gap-4 rounded-xl border p-4 sm:flex-row sm:items-center ${
              currentDayObj?.isRestDay
                ? 'border-sky-200 bg-sky-50/70 text-sky-950'
                : 'border-indigo-100 bg-indigo-50/40 text-slate-900'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  currentDayObj?.isRestDay
                    ? 'bg-sky-600 text-white'
                    : 'bg-indigo-600 text-white'
                }`}
              >
                {currentDayObj?.isRestDay ? (
                  <Coffee className="h-5 w-5" />
                ) : (
                  <Calendar className="h-5 w-5" />
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                    Hari ke-{currentDayNum} dari {totalDaysNum} ({currentDayObj?.dayName})
                  </span>
                  {currentDayObj?.isRestDay ? (
                    <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-800 ring-1 ring-sky-300">
                      Rest / Recovery Day (Streak Aman)
                    </span>
                  ) : (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                      Hari Belajar Aktif • Target {roadmap.dailyMinutes} Menit
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  Fokus Anak Tangga: {currentDayObj?.milestoneTitle}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {roadmap.generatorMessage}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-start gap-1.5 sm:items-end">
              <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                {roadmap.generatedMode === 'ai_oneshot'
                  ? 'Gemini AI Concrete Curriculum'
                  : 'Local Smart Schedule (0 Token)'}
              </span>
              {roadmap.pdfMeta?.fileName && (
                <span className="text-[11px] text-slate-500">
                  📄 Sumber PDF: <strong>{roadmap.pdfMeta.fileName}</strong>
                </span>
              )}
            </div>
          </div>

          {/* Grid: Daftar Anak Tangga (Milestones) & Pratinjau Jadwal Hari */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Daftar Anak Tangga (Milestones) (7 cols) */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                  <Layers className="h-4 w-4 text-indigo-600" />
                  Urutan Anak Tangga (Milestones) &amp; Target Terukur
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setManualMilestones(roadmap.milestones);
                    setIsEditingActiveMilestones((prev) => !prev);
                  }}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  {isEditingActiveMilestones ? 'Tutup Editor' : 'Edit Milestone Manual'}
                </button>
              </div>

              {isEditingActiveMilestones ? (
                <div className="mt-3 space-y-2.5 rounded-xl border border-indigo-100 bg-white p-3.5">
                  {manualMilestones.map((m, idx) => (
                    <div key={m.id || idx} className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-400">#{idx + 1}</span>
                      <input
                        type="text"
                        value={m.title}
                        onChange={(e) => handleUpdateMilestoneTitle(m.id, e.target.value)}
                        className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-900"
                      />
                      {manualMilestones.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveManualMilestone(m.id)}
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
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
                      placeholder="Tambah anak tangga baru..."
                      className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleAddManualMilestone}
                      className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                    >
                      + Tambah
                    </button>
                  </div>
                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={handleSaveActiveMilestonesEdit}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                    >
                      Simpan &amp; Distribusikan Rentang Hari
                    </button>
                  </div>
                </div>
              ) : (
                <ol className="mt-3.5 space-y-3">
                  {roadmap.milestones.map((ms) => {
                    const isCurrent =
                      currentDayNum >= ms.startDay && currentDayNum <= ms.endDay;
                    const isPast = currentDayNum > ms.endDay;

                    return (
                      <li
                        key={ms.id}
                        className={`flex flex-col justify-between gap-2 rounded-xl border p-3.5 transition ${
                          isCurrent
                            ? 'border-indigo-300 bg-white shadow-sm ring-1 ring-indigo-100'
                            : isPast
                            ? 'border-emerald-200/80 bg-emerald-50/40'
                            : 'border-slate-200/70 bg-white/70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <span
                              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                isPast
                                  ? 'bg-emerald-600 text-white'
                                  : isCurrent
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {isPast ? '✓' : ms.order}
                            </span>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-xs font-bold text-slate-900 sm:text-sm">
                                  {ms.title}
                                </p>
                                {isCurrent && (
                                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                                    Fase Aktif
                                  </span>
                                )}
                              </div>
                              {ms.description && (
                                <p className="mt-1 text-xs text-slate-600">
                                  {ms.description}
                                </p>
                              )}
                              {ms.measurableOutcome && (
                                <p className="mt-1.5 flex items-start gap-1.5 rounded-lg bg-indigo-50/60 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-900">
                                  <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
                                  <span>{ms.measurableOutcome}</span>
                                </p>
                              )}
                            </div>
                          </div>

                          <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                            Hari {ms.startDay}–{ms.endDay}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            {/* Right: Pratinjau Jadwal Hari & Explorer (5 cols) */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                    <ChevronRight className="h-4 w-4 text-indigo-600" />
                    Pratinjau Jadwal Harian
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-slate-500">Lihat Hari:</span>
                    <input
                      type="number"
                      min={1}
                      max={totalDaysNum}
                      value={previewDayNumber}
                      onChange={(e) =>
                        setPreviewDayNumber(
                          Math.min(
                            totalDaysNum,
                            Math.max(1, Number(e.target.value) || 1)
                          )
                        )
                      }
                      className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center text-xs font-bold text-indigo-700"
                    />
                    <span className="text-slate-400">/ {totalDaysNum}</span>
                  </div>
                </div>

                {inspectedDayObj ? (
                  <div className="mt-3.5 rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-indigo-700">
                        Hari ke-{inspectedDayObj.dayNumber} ({inspectedDayObj.dayName})
                      </span>
                      {inspectedDayObj.isRestDay ? (
                        <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                          Rest / Recovery Day
                        </span>
                      ) : (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                          Target {inspectedDayObj.targetMinutes} Menit
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 text-xs font-bold text-slate-800">
                      Tahap: {inspectedDayObj.milestoneTitle}
                    </p>

                    <ul className="mt-3 space-y-2.5 border-t border-slate-100 pt-2.5">
                      {inspectedDayObj.quests.map((q) => (
                        <li
                          key={q.id}
                          className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-slate-900">
                              • {q.title}
                            </span>
                            <span className="shrink-0 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                              {q.estimatedMinutes}m • +{q.xp}XP
                            </span>
                          </div>
                          {q.measurableTarget && (
                            <p className="mt-1 text-[11px] text-slate-500">
                              🎯 {q.measurableTarget}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>

              <div className="mt-4 border-t border-slate-200/70 pt-3">
                {currentDayNum < totalDaysNum ? (
                  <button
                    type="button"
                    onClick={onAdvanceDay}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-600"
                  >
                    <FastForward className="h-4 w-4" />
                    {currentDayObj?.isRestDay
                      ? `Lewati Rest Day & Lanjut ke Hari ke-${currentDayNum + 1} (Streak Aman)`
                      : `Maju ke Hari Berikutnya (Hari ke-${currentDayNum + 1} / ${totalDaysNum})`}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowConfirmRegenerate(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Buat Jadwal Roadmap Baru
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================
          MODE B: FORM SETUP TUJUAN, PDF & JADWAL WAKTU (TANPA LIMIT DURASI)
          ======================================================================== */}
      {isConfiguring && (
        <form onSubmit={handleGenerateSchedule} className="mt-5 space-y-6">
          {/* Gemini AI Banner */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50/90 via-violet-50/70 to-sky-50/70 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
              <div>
                <p className="text-xs font-bold text-indigo-950 sm:text-sm">
                  {activeApiKey.source !== 'none'
                    ? '✅ Gemini AI Aktif — Siap Menyusun Langkah Konkret & Target Terukur!'
                    : '💡 Hubungkan Gemini API Key Kamu untuk Kurikulum AI yang Lebih Konkret & Terukur'}
                </p>
                <p className="mt-0.5 text-xs text-indigo-800">
                  {activeApiKey.source !== 'none'
                    ? 'Gemini akan memecah Tujuan Akhir dan PDF kamu menjadi fase, sub-modul spesifik, dan indikator angka yang jelas.'
                    : 'Klik tombol "Atur Gemini API Key" di sebelah kanan untuk memasukkan key kamu (atau langsung Generate dengan Local Smart Fallback).'}
                </p>
              </div>
            </div>
            {onOpenApiKeyModal && (
              <button
                type="button"
                onClick={onOpenApiKeyModal}
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 sm:self-center"
              >
                <Key className="h-3.5 w-3.5" />
                {activeApiKey.source !== 'none' ? 'Ubah Gemini API Key' : 'Atur Gemini API Key'}
              </button>
            )}
          </div>

          {/* (a) Tujuan Akhir & (b) Upload PDF */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  1. Tujuan Akhir (End Goal) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  placeholder="Contoh: Menguasai Full-Stack Web Development & Meluncurkan SaaS dalam 4 Bulan"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              {/* (c) Hari Aktif Belajar */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    3. Hari Aktif Belajar ({activeDays.length} Hari/Minggu)
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Hari tidak dicentang = Rest / Recovery Day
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
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        <span>{isSelected ? '✓' : '○'}</span>
                        <span>{day.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* (b) Upload File .pdf */}
            <div className="lg:col-span-5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                2. Upload Silabus / Materi .PDF (Opsional — Client-Side)
              </label>
              <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-4 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30">
                <Upload className="h-6 w-6 text-indigo-600" />
                <span className="mt-1.5 text-xs font-bold text-slate-700">
                  {isParsingPdf
                    ? 'Mengekstrak teks PDF di browser...'
                    : pdfMeta
                    ? `Ganti File PDF (${pdfMeta.fileName})`
                    : 'Klik untuk Pilih File .PDF'}
                </span>
                <span className="mt-0.5 text-[11px] text-slate-500">
                  Diekstrak langsung di browser dengan pdfjs-dist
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
                      ? 'border-amber-300 bg-amber-50 text-amber-900'
                      : 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    <FileText className="h-4 w-4 shrink-0" />
                    <span className="truncate">{pdfMeta.fileName}</span>
                    <span className="ml-auto shrink-0 rounded bg-white/80 px-2 py-0.5 text-[10px]">
                      {pdfMeta.pageCount} Hal • {pdfMeta.wordCount} Kata
                    </span>
                  </div>
                  {pdfMeta.warningMessage ? (
                    <p className="mt-1.5 text-[11px] leading-relaxed text-amber-800">
                      ⚠️ {pdfMeta.warningMessage}
                    </p>
                  ) : (
                    <p className="mt-1 line-clamp-2 text-[11px] text-emerald-800">
                      Cuplikan: &ldquo;{pdfMeta.text.slice(0, 140)}...&rdquo;
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* (d) Target Durasi Belajar per Hari & (e) Jangka Waktu Total Hari TANPA LIMIT */}
          <div className="grid grid-cols-1 gap-6 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 sm:p-5 lg:grid-cols-12">
            {/* Target Menit / Hari */}
            <div className="lg:col-span-5">
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                <Clock className="h-3.5 w-3.5 text-indigo-600" />
                4. Target Durasi Belajar / Hari: {formatMinutesLabel(dailyMinutes)}
              </label>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {DAILY_MINUTE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDailyMinutes(preset)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      Number(dailyMinutes) === preset
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {preset} Menit
                  </button>
                ))}
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={10}
                    value={dailyMinutes}
                    onChange={(e) => setDailyMinutes(e.target.value)}
                    className="w-20 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900"
                  />
                  <span className="text-xs text-slate-500">mnt</span>
                </div>
              </div>
            </div>

            {/* Jangka Waktu Total Hari (Tanpa Limit — Mendukung 3-5+ Bulan atau Bebas) */}
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                  <Calendar className="h-3.5 w-3.5 text-indigo-600" />
                  5. Jangka Waktu Total (Bebas Tanpa Limit): {formatDurationDaysLabel(durationDays)}
                </label>
                <span className="text-[11px] font-semibold text-indigo-700">
                  Mendukung 3–5+ Bulan / Jangka Panjang
                </span>
              </div>

              {/* Preset Bulan (2 Minggu s/d 6 Bulan) */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {DURATION_DAY_PRESETS.map((preset) => (
                  <button
                    key={preset.days}
                    type="button"
                    onClick={() => setDurationDays(preset.days)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                      Number(durationDays) === preset.days
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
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
                    placeholder="Contoh: 120"
                    className="w-28 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-900"
                  />
                  <span className="text-xs font-semibold text-slate-600">
                    Hari (Bebas Tanpa Batas Maksimum)
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleAutoRecommendDuration}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-amber-600"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Sarankan Durasi Otomatis
                </button>
              </div>

              {estimationResult && (
                <div className="mt-2.5 rounded-xl border border-indigo-200 bg-indigo-50/80 p-3 text-xs text-indigo-950">
                  <p className="font-bold text-indigo-900">
                    💡 Rekomendasi: {formatDurationDaysLabel(estimationResult.recommendedDurationDays)} (
                    {estimationResult.requiredActiveDays} Hari Aktif +{' '}
                    {estimationResult.estimatedRestDays} Rest Day)
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-indigo-800">
                    {estimationResult.rationale}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Fallback Aman & Editor Anak Tangga (Milestones) Manual */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  6. Referensi Anak Tangga / Fase Utama (Bisa Diedit Manual atau Diperkaya oleh Gemini AI)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Jika Gemini AI aktif, AI akan memecah dan mempertajam fase-fase ini menjadi sub-modul harian yang konkret &amp; terukur.
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                {manualMilestones.length} Fase
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {manualMilestones.map((ms, index) => (
                <div key={ms.id || index} className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">
                    {index + 1}
                  </span>
                  <input
                    type="text"
                    value={ms.title}
                    onChange={(e) => handleUpdateMilestoneTitle(ms.id, e.target.value)}
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 outline-none focus:border-indigo-500"
                  />
                  {manualMilestones.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveManualMilestone(ms.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Hapus tahap ini"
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
                placeholder="Ketik judul fase / anak tangga baru..."
                className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
              />
              <button
                type="button"
                onClick={handleAddManualMilestone}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Fase
              </button>
            </div>
          </div>

          {/* Submit Row */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            {roadmap && (
              <button
                type="button"
                onClick={() => setIsConfiguring(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Kembali ke Roadmap Aktif
              </button>
            )}
            <button
              type="submit"
              disabled={isGenerating}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {isGenerating
                ? 'Menyusun Kurikulum Konkret dengan Gemini AI...'
                : activeApiKey.source !== 'none'
                ? `Generate Jadwal ${durationDays} Hari dengan Gemini AI (One-Shot)`
                : `Generate Jadwal ${durationDays} Hari (Mode Lokal)`}
            </button>
          </div>

          {formError && (
            <p className="text-xs font-semibold text-rose-600">{formError}</p>
          )}
        </form>
      )}
    </section>
  );
}
