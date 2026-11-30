import React, { useState, useEffect, useCallback } from 'react';
import {
  Gamepad2,
  Sparkles,
  Flame,
  AlertTriangle,
  CheckCircle2,
  Map,
  LayoutDashboard,
  HeartHandshake,
  Key,
  X,
  RotateCcw,
  Smartphone,
  Download,
  Copy,
  Upload,
  Columns,
} from 'lucide-react';
import EndGoalCard from './components/EndGoalCard';
import PlayerStatsSection from './components/PlayerStatsSection';
import SmartRoadmapPlanner from './components/SmartRoadmapPlanner';
import DailyQuestsSection from './components/DailyQuestsSection';
import GoodHabitsSection from './components/GoodHabitsSection';
import {
  loadStateFromStorage,
  saveStateToStorage,
  getInitialState,
  calculateXpStats,
  hasEarnedStrikeToday,
  toggleQuestCompletion,
  toggleQuestStep,
  toggleHabitCompletion,
  advanceToNextDay,
  applyRoadmapToState,
  formatDisplayDate,
} from './utils/gamification';
import { normalizeQuest } from './utils/questDetails';
import {
  getConfiguredApiKey,
  saveLocalApiKey,
} from './utils/roadmapGenerator';

export default function App() {
  const [gameState, setGameState] = useState(() => loadStateFromStorage());
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'roadmap' | 'habits'
  const [banner, setBanner] = useState(null);

  // Xiaomi Pad 8 Tablet Landscape Split-View Toggle (2 columns vs 1 column on lg/tablet screens)
  const [tabletSplitView, setTabletSplitView] = useState(true);

  // Android PWA Install Prompt (Chrome on Poco X6 Pro & Xiaomi Pad 8)
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState(null);

  // Gemini API Key Pop-up Modal State
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [apiKeyInfo, setApiKeyInfo] = useState(() => getConfiguredApiKey());
  const [apiKeyInput, setApiKeyInput] = useState(() =>
    getConfiguredApiKey().source === 'localStorage'
      ? getConfiguredApiKey().apiKey
      : ''
  );

  // Cross-Device Sync Modal (Poco X6 Pro <-> Xiaomi Pad 8 <-> Laptop)
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [syncImportText, setSyncImportText] = useState('');
  const [showConfirmResetModal, setShowConfirmResetModal] = useState(false);

  // Sync every state update to localStorage
  useEffect(() => {
    saveStateToStorage(gameState);
  }, [gameState]);

  // Listen for Android Chrome PWA beforeinstallprompt event
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Auto-dismiss feedback banner after 5 seconds
  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => setBanner(null), 5000);
    return () => clearTimeout(timer);
  }, [banner]);

  const xpStats = calculateXpStats(gameState.totalXp);
  const hasStrikeToday = hasEarnedStrikeToday(
    gameState.lastStrikeDate,
    gameState.currentDate
  );

  const handleInstallPwa = async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredInstallPrompt(null);
      setBanner({
        tone: 'emerald',
        title: 'Aplikasi Sedang Diinstal!',
        message: 'Game of Life telah ditambahkan ke layar utama perangkatmu.',
      });
    }
  };

  // Cross-Device Sync Handlers (Poco X6 Pro <-> Xiaomi Pad 8)
  const handleCopySyncCode = async () => {
    try {
      const payload = JSON.stringify(gameState);
      await navigator.clipboard.writeText(payload);
      setBanner({
        tone: 'emerald',
        title: 'Kode Sinkronisasi Disalin!',
        message: 'Kirim kode ini (misal lewat WhatsApp/Telegram Saved Messages) lalu tempel di Poco X6 Pro atau Xiaomi Pad 8 kamu.',
      });
    } catch (err) {
      setBanner({
        tone: 'rose',
        title: 'Gagal Menyalin Otomatis',
        message: 'Gunakan tombol Download File Backup (.json) di bawah.',
      });
    }
  };

  const handleDownloadBackupFile = () => {
    const payload = JSON.stringify(gameState, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `game-of-life-backup-${gameState.currentDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSyncData = (rawJsonString) => {
    try {
      const parsed = JSON.parse(rawJsonString);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.quests)) {
        throw new Error('Format data tidak valid.');
      }
      saveStateToStorage(parsed);
      const reloaded = loadStateFromStorage();
      setGameState(reloaded);
      setSyncImportText('');
      setShowSyncModal(false);
      setBanner({
        tone: 'emerald',
        title: 'Data Berhasil Disinkronkan!',
        message: `Progres Level ${calculateXpStats(reloaded.totalXp).level} (${reloaded.totalXp} XP) & Roadmap berhasil dimuat di perangkat ini.`,
      });
    } catch (err) {
      setBanner({
        tone: 'rose',
        title: 'Gagal Mengimpor Data',
        message: 'Pastikan kode JSON atau file backup yang dimasukkan benar dan utuh.',
      });
    }
  };

  const handleUploadBackupFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    handleImportSyncData(text);
  };

  const handleSaveApiKeyModal = (e) => {
    e.preventDefault();
    saveLocalApiKey(apiKeyInput);
    const updatedInfo = getConfiguredApiKey();
    setApiKeyInfo(updatedInfo);
    setShowApiKeyModal(false);
    setBanner({
      tone: updatedInfo.source !== 'none' ? 'emerald' : 'slate',
      title:
        updatedInfo.source !== 'none'
          ? 'Gemini API Key Berhasil Disimpan!'
          : 'Gemini API Key Dihapus',
      message:
        updatedInfo.source !== 'none'
          ? 'Sekarang kamu bisa membuat kurikulum konkret jangka panjang (Objective, Steps, Key Concepts) dengan Gemini AI.'
          : 'Aplikasi kembali menggunakan mode Local Smart Fallback.',
    });
  };

  const handleUpdateEndGoal = useCallback((updatedGoal) => {
    setGameState((prev) => ({
      ...prev,
      endGoal: {
        ...prev.endGoal,
        ...updatedGoal,
        updatedAt: prev.currentDate,
      },
      roadmap: prev.roadmap
        ? {
            ...prev.roadmap,
            endGoalTitle: updatedGoal.title || prev.roadmap.endGoalTitle,
          }
        : null,
    }));
    setBanner({
      tone: 'indigo',
      title: 'Tujuan Akhir Diperbarui',
      message: 'End Goal aktif telah disimpan ke localStorage.',
    });
  }, []);

  const handleApplyRoadmap = useCallback((newRoadmap) => {
    setGameState((prev) => applyRoadmapToState(prev, newRoadmap));
    setBanner({
      tone: 'emerald',
      title: `Smart Roadmap (${newRoadmap.durationDays} Hari) Berhasil Dibuat!`,
      message: `${newRoadmap.generatorMessage} Misi Hari ke-1 sudah siap di Dashboard.`,
    });
  }, []);

  const handleUpdateRoadmapMilestones = useCallback((updatedMilestones) => {
    setGameState((prev) => {
      if (!prev.roadmap) return prev;
      return {
        ...prev,
        roadmap: {
          ...prev.roadmap,
          milestones: updatedMilestones,
        },
      };
    });
    setBanner({
      tone: 'indigo',
      title: 'Anak Tangga (Milestones) Diperbarui',
      message: 'Perubahan daftar dan rentang hari milestone telah disimpan ke localStorage.',
    });
  }, []);

  const handleToggleQuest = useCallback((questId) => {
    setGameState((prev) => {
      const { nextState, event } = toggleQuestCompletion(prev, questId);

      if (event?.type === 'QUEST_COMPLETED') {
        const parts = [`+${event.xpGained} XP dari "${event.questTitle}".`];
        if (event.strikeIncremented) {
          parts.push(`Daily Strike bertambah menjadi ${event.newStrike} hari!`);
        }
        if (event.leveledUp) {
          parts.push(`Selamat! Kamu naik ke Level ${event.newLevel}!`);
        }

        setBanner({
          tone: event.leveledUp
            ? 'violet'
            : event.strikeIncremented
            ? 'amber'
            : 'emerald',
          title: event.leveledUp
            ? `LEVEL UP! Sekarang Level ${event.newLevel}`
            : event.strikeIncremented
            ? `Daily Strike +1 (${event.newStrike} Hari Beruntun!)`
            : 'Misi Selesai!',
          message: parts.join(' '),
        });
      } else if (event?.type === 'QUEST_UNCHECKED') {
        setBanner({
          tone: 'slate',
          title: 'Status Misi Dibatalkan',
          message: `-${event.xpLost} XP dikurangi karena centang "${event.questTitle}" dibatalkan.`,
        });
      }

      return nextState;
    });
  }, []);

  const handleToggleQuestStep = useCallback(
    (questId, stepId, dayNumber = null) => {
      setGameState((prev) => toggleQuestStep(prev, questId, stepId, dayNumber));
    },
    []
  );

  const handleAddQuest = useCallback(
    ({
      title,
      objective,
      steps,
      keyConcepts,
      xp,
      estimatedMinutes,
      category,
    }) => {
      const newQuest = normalizeQuest({
        id: `quest-${Date.now()}`,
        title,
        objective,
        steps,
        keyConcepts,
        xp: Number(xp),
        estimatedMinutes: Number(estimatedMinutes) || 30,
        category: category || 'Intelligence',
        completed: false,
        completedAt: null,
      });

      setGameState((prev) => ({
        ...prev,
        quests: [...prev.quests, newQuest],
      }));

      setBanner({
        tone: 'indigo',
        title: 'Misi Harian Ditambahkan',
        message: `"${title}" (${newQuest.estimatedMinutes} menit • +${xp} XP) lengkap dengan Objective & Steps berhasil ditambahkan.`,
      });
    },
    []
  );

  const handleDeleteQuest = useCallback((questId) => {
    setGameState((prev) => ({
      ...prev,
      quests: prev.quests.filter((q) => q.id !== questId),
    }));
  }, []);

  const handleToggleHabit = useCallback((habitId) => {
    setGameState((prev) => {
      const { nextState, event } = toggleHabitCompletion(prev, habitId);

      if (event?.type === 'HABIT_COMPLETED') {
        const parts = [
          `+${event.xpGained} XP dari kebiasaan "${event.habitTitle}" (Streak Kebiasaan: ${event.habitStreak} hari).`,
        ];
        if (event.strikeIncremented) {
          parts.push(`Daily Strike bertambah menjadi ${event.newStrike} hari!`);
        }
        if (event.leveledUp) {
          parts.push(`Selamat! Kamu naik ke Level ${event.newLevel}!`);
        }

        setBanner({
          tone: event.leveledUp
            ? 'violet'
            : event.strikeIncremented
            ? 'amber'
            : 'emerald',
          title: event.leveledUp
            ? `LEVEL UP! Sekarang Level ${event.newLevel}`
            : `Kebiasaan Baik Selesai! (+${event.xpGained} XP)`,
          message: parts.join(' '),
        });
      }

      return nextState;
    });
  }, []);

  const handleAddHabit = useCallback(({ title, targetMetric, category, xp }) => {
    const newHabit = {
      id: `habit-${Date.now()}`,
      title,
      targetMetric,
      category: category || 'Discipline',
      xp: Number(xp) || 20,
      streak: 0,
      bestStreak: 0,
      totalCompletions: 0,
      completedToday: false,
      lastCompletedDate: null,
    };

    setGameState((prev) => ({
      ...prev,
      habits: [...(prev.habits || []), newHabit],
    }));

    setBanner({
      tone: 'emerald',
      title: 'Kebiasaan Baik Baru Ditambahkan',
      message: `"${title}" (+${newHabit.xp} XP/hari) siap dibangun secara konsisten.`,
    });
  }, []);

  const handleAddMultipleHabits = useCallback((newHabits) => {
    setGameState((prev) => ({
      ...prev,
      habits: [...(prev.habits || []), ...newHabits],
    }));
    setBanner({
      tone: 'emerald',
      title: `${newHabits.length} Kebiasaan Baik dari Gemini AI Ditambahkan!`,
      message: 'Rekomendasi kebiasaan terukur yang disesuaikan dengan Tujuan Akhirmu telah masuk ke daftar.',
    });
  }, []);

  const handleDeleteHabit = useCallback((habitId) => {
    setGameState((prev) => ({
      ...prev,
      habits: (prev.habits || []).filter((h) => h.id !== habitId),
    }));
  }, []);

  const handleAdvanceNextDay = useCallback((daysToAdvance = 1) => {
    setGameState((prev) => {
      const {
        nextState,
        streakReset,
        previousStreak,
        protectedByRestDay,
      } = advanceToNextDay(prev, daysToAdvance);

      const roadmapDayLabel = nextState.roadmap
        ? ` (Roadmap Hari ke-${nextState.roadmap.currentDay} / ${nextState.roadmap.durationDays})`
        : '';

      if (streakReset) {
        setBanner({
          tone: 'rose',
          title: 'Daily Strike Reset ke 0!',
          message: `Melewati lebih dari 1 hari aktif tanpa menyelesaikan misi/kebiasaan (streak sebelumnya: ${previousStreak} hari).`,
        });
      } else if (protectedByRestDay) {
        setBanner({
          tone: 'emerald',
          title: `Lanjut dari Rest Day ke ${formatDisplayDate(nextState.currentDate)}${roadmapDayLabel}`,
          message: `Daily Strike kamu (${nextState.dailyStrike} hari) tetap aman tanpa penalti karena hari sebelumnya adalah Rest / Recovery Day!`,
        });
      } else {
        setBanner({
          tone: 'indigo',
          title: `Berpindah ke ${formatDisplayDate(nextState.currentDate)}${roadmapDayLabel}`,
          message:
            nextState.dailyStrike > 0
              ? `Misi & kebiasaan hari ini telah dimuat dari localStorage (0 Token). Selesaikan minimal 1 aktivitas untuk melanjutkan streak ${nextState.dailyStrike} harimu!`
              : 'Hari baru dimulai. Selesaikan misi atau kebiasaan pertamamu hari ini untuk +1 Daily Strike!',
        });
      }

      return nextState;
    });
  }, []);

  const handleResetAllData = useCallback(() => {
    const freshState = getInitialState();
    setGameState(freshState);
    setShowConfirmResetModal(false);
    setBanner({
      tone: 'slate',
      title: 'Data Berhasil Di-reset',
      message: 'Seluruh progres di localStorage telah dikembalikan ke kondisi awal.',
    });
  }, []);

  const activeRoadmap = gameState.roadmap;
  const currentRoadmapDayObj =
    activeRoadmap && Array.isArray(activeRoadmap.days)
      ? activeRoadmap.days.find(
          (d) => Number(d.dayNumber) === Number(activeRoadmap.currentDay)
        )
      : null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Navbar: Optimized for Poco X6 Pro (Compact Header) & Xiaomi Pad 8 (Full Tab Bar) */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm sm:h-10 sm:w-10">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-lg">
                Game of Life
              </h1>
              <p className="text-[10px] text-slate-500 sm:text-[11px]">
                {formatDisplayDate(gameState.currentDate)}
              </p>
            </div>
          </div>

          {/* Center Navigation Tabs (Visible on Xiaomi Pad 8 Tablet & Laptop, hidden on Poco X6 Pro where Bottom Bar is used) */}
          <nav
            aria-label="Tablet and Desktop Navigation"
            className="hidden items-center gap-1 rounded-xl bg-slate-100 p-1 md:flex"
          >
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                activeTab === 'dashboard'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span>Dashboard</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('roadmap')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                activeTab === 'roadmap'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Map className="h-3.5 w-3.5" />
              <span>Smart Roadmap &amp; Planner</span>
              {activeRoadmap && (
                <span className="rounded-full bg-indigo-100 px-1.5 py-0.2 text-[10px] font-extrabold text-indigo-700">
                  H-{activeRoadmap.currentDay}/{activeRoadmap.durationDays}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('habits')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                activeTab === 'habits'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <HeartHandshake className="h-3.5 w-3.5" />
              <span>Kebiasaan</span>
            </button>
          </nav>

          {/* Right Quick Actions: Install PWA, Sync Poco/Pad, AI Key & Player Level */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {deferredInstallPrompt && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
                title="Install aplikasi di Poco X6 Pro / Xiaomi Pad 8"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Install App</span>
              </button>
            )}

            {/* Xiaomi Pad 8 Split-View Toggle (Visible on large tablet landscape) */}
            {activeTab === 'dashboard' && (
              <button
                type="button"
                onClick={() => setTabletSplitView((prev) => !prev)}
                className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 lg:inline-flex"
                title="Ubah tampilan 2 Kolom (Xiaomi Pad 8 Landscape) atau 1 Kolom"
              >
                <Columns className="h-3.5 w-3.5 text-indigo-600" />
                <span>{tabletSplitView ? 'Mode 2 Kolom' : 'Mode 1 Kolom'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSyncModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
              title="Sinkronisasi data antara Poco X6 Pro & Xiaomi Pad 8"
            >
              <Smartphone className="h-3.5 w-3.5 text-indigo-600" />
              <span className="hidden sm:inline">Sync</span>
            </button>

            <button
              type="button"
              onClick={() => setShowApiKeyModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                apiKeyInfo.source !== 'none'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700'
              }`}
              title="Atur Gemini API Key"
            >
              <Key className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {apiKeyInfo.source !== 'none' ? 'AI Aktif' : 'AI Key'}
              </span>
            </button>

            <div className="flex items-center gap-1 rounded-xl bg-indigo-600 px-2.5 py-1.5 text-xs font-bold text-white shadow-sm sm:gap-1.5 sm:px-3">
              <span>Lv.{xpStats.level}</span>
              <span className="text-indigo-200">•</span>
              <span>{xpStats.totalXp}XP</span>
            </div>
          </div>
        </div>
      </header>

      {/* Pop-up Modal: Sinkronisasi Data Antar-Perangkat (Poco X6 Pro <-> Xiaomi Pad 8) */}
      {showSyncModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Smartphone className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Sinkronisasi &amp; Backup Data (Poco X6 Pro &harr; Xiaomi Pad 8)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Pindahkan seluruh progres XP, Streak, Kebiasaan &amp; Roadmap antar perangkat
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSyncModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Export Section */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-xs font-bold text-slate-800">
                  1. Kirim Data dari Perangkat Ini (Export)
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Salin Kode Sync lalu kirim lewat chat (WhatsApp/Telegram) ke perangkat satunya, atau unduh sebagai file `.json`.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopySyncCode}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Salin Kode Sync ke Clipboard
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadBackupFile}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download File Backup (.json)
                  </button>
                </div>
              </div>

              {/* Import Section */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-bold text-slate-800">
                  2. Terima Data di Perangkat Ini (Import)
                </p>
                <textarea
                  rows={3}
                  value={syncImportText}
                  onChange={(e) => setSyncImportText(e.target.value)}
                  placeholder="Tempel (Paste) Kode Sync JSON dari perangkat lain di sini..."
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                />
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Pilih File .json</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={handleUploadBackupFile}
                      className="sr-only"
                    />
                  </label>

                  <button
                    type="button"
                    disabled={!syncImportText.trim()}
                    onClick={() => handleImportSyncData(syncImportText.trim())}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Muat &amp; Sinkronkan Data
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pop-up Modal: Gemini API Key Configuration */}
      {showApiKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Key className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Pengaturan Gemini API Key
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Disimpan aman hanya di localStorage perangkat ini
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowApiKeyModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveApiKeyModal} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Masukkan Gemini API Key (Google AI Studio)
                </label>
                <input
                  type="password"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="AIzaSy..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                  autoFocus
                />
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                  Digunakan saat menekan tombol Generate untuk menyusun Objective, 2–4 Steps, dan Key Concepts secara spesifik.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                {apiKeyInfo.source === 'localStorage' && (
                  <button
                    type="button"
                    onClick={() => {
                      setApiKeyInput('');
                      saveLocalApiKey('');
                      setApiKeyInfo(getConfiguredApiKey());
                      setShowApiKeyModal(false);
                    }}
                    className="mr-auto text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Hapus Key
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowApiKeyModal(false)}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
                >
                  Simpan API Key
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main Content: Responsive container for Poco X6 Pro (pb-24 for bottom bar) & Xiaomi Pad 8 (max-w-6xl) */}
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-3.5 pt-5 pb-24 sm:space-y-6 sm:px-6 sm:py-7 md:pb-10 lg:px-8">
        {banner && (
          <div
            role="status"
            className={`flex items-start justify-between gap-3 rounded-2xl border p-4 shadow-sm transition-all ${
              banner.tone === 'violet'
                ? 'border-violet-200 bg-violet-50 text-violet-950'
                : banner.tone === 'amber'
                ? 'border-amber-200 bg-amber-50 text-amber-950'
                : banner.tone === 'emerald'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                : banner.tone === 'rose'
                ? 'border-rose-200 bg-rose-50 text-rose-950'
                : 'border-indigo-200 bg-indigo-50/80 text-indigo-950'
            }`}
          >
            <div className="flex items-start gap-3">
              {banner.tone === 'rose' ? (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              ) : banner.tone === 'amber' ? (
                <Flame className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              ) : banner.tone === 'violet' ? (
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-violet-600" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              )}
              <div>
                <p className="text-xs font-bold sm:text-sm">{banner.title}</p>
                <p className="mt-0.5 text-xs opacity-90">{banner.message}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="rounded-lg px-2 py-1 text-xs font-semibold opacity-70 hover:opacity-100"
            >
              Tutup
            </button>
          </div>
        )}

        {/* TAB 1: DASHBOARD */}
        {activeTab === 'dashboard' && (
          <>
            <EndGoalCard
              endGoal={gameState.endGoal}
              onUpdateEndGoal={handleUpdateEndGoal}
            />

            <PlayerStatsSection
              xpStats={xpStats}
              dailyStrike={gameState.dailyStrike}
              hasStrikeToday={hasStrikeToday}
              lastStrikeDate={gameState.lastStrikeDate}
              currentDate={gameState.currentDate}
            />

            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50/80 via-white to-sky-50/70 p-4 shadow-xs sm:flex-row sm:items-center sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                  <Map className="h-5 w-5" />
                </div>
                <div>
                  {activeRoadmap ? (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                          Roadmap Hari ke-{activeRoadmap.currentDay} dari {activeRoadmap.durationDays}
                        </span>
                        <span className="text-xs text-slate-500">
                          • {formatDisplayDate(gameState.currentDate)}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-800 sm:text-sm">
                        {currentRoadmapDayObj?.milestoneTitle || activeRoadmap.endGoalTitle}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-xs font-bold text-slate-900 sm:text-sm">
                        Ingin Menyusun Jadwal Misi 3–5+ Bulan dengan Rincian Objective &amp; Steps?
                      </p>
                      <p className="text-xs text-slate-500">
                        Buka menu Smart Roadmap &amp; Planner untuk memecah Tujuan Akhirmu menjadi langkah harian yang bisa dibuka-tutup.
                      </p>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('roadmap')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  <Map className="h-3.5 w-3.5" />
                  {activeRoadmap ? 'Buka Hierarki Roadmap' : 'Buka Smart Roadmap & Planner'}
                </button>
              </div>
            </div>

            {/* Adaptive Grid: On Xiaomi Pad 8 Landscape (lg+ when tabletSplitView=true), Daily Quests & Good Habits sit side-by-side */}
            <div
              className={
                tabletSplitView
                  ? 'grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start'
                  : 'space-y-6'
              }
            >
              <div className={tabletSplitView ? 'lg:col-span-7' : ''}>
                <DailyQuestsSection
                  quests={gameState.quests}
                  onToggleQuest={handleToggleQuest}
                  onToggleQuestStep={handleToggleQuestStep}
                  onAddQuest={handleAddQuest}
                  onDeleteQuest={handleDeleteQuest}
                  hasStrikeToday={hasStrikeToday}
                  roadmap={gameState.roadmap}
                  onAdvanceDay={() => handleAdvanceNextDay(1)}
                  onOpenRoadmapTab={() => setActiveTab('roadmap')}
                />
              </div>

              <div className={tabletSplitView ? 'lg:col-span-5' : ''}>
                <GoodHabitsSection
                  habits={gameState.habits}
                  endGoalTitle={gameState.endGoal?.title}
                  onToggleHabit={handleToggleHabit}
                  onAddHabit={handleAddHabit}
                  onAddMultipleHabits={handleAddMultipleHabits}
                  onDeleteHabit={handleDeleteHabit}
                  onOpenApiKeyModal={() => setShowApiKeyModal(true)}
                />
              </div>
            </div>
          </>
        )}

        {/* TAB 2: SMART ROADMAP & PLANNER VIEW */}
        {activeTab === 'roadmap' && (
          <SmartRoadmapPlanner
            endGoal={gameState.endGoal}
            currentDate={gameState.currentDate}
            roadmap={gameState.roadmap}
            onApplyRoadmap={handleApplyRoadmap}
            onAdvanceDay={() => handleAdvanceNextDay(1)}
            onUpdateRoadmapMilestones={handleUpdateRoadmapMilestones}
            onToggleQuestStep={handleToggleQuestStep}
            onOpenApiKeyModal={() => setShowApiKeyModal(true)}
            apiKeyInfo={apiKeyInfo}
          />
        )}

        {/* TAB 3: KEBIASAAN BAIK VIEW */}
        {activeTab === 'habits' && (
          <GoodHabitsSection
            habits={gameState.habits}
            endGoalTitle={gameState.endGoal?.title}
            onToggleHabit={handleToggleHabit}
            onAddHabit={handleAddHabit}
            onAddMultipleHabits={handleAddMultipleHabits}
            onDeleteHabit={handleDeleteHabit}
            onOpenApiKeyModal={() => setShowApiKeyModal(true)}
          />
        )}
      </main>

      {/* POCO X6 PRO MOBILE BOTTOM NAVIGATION BAR (Thumb-Friendly One-Handed Navigation) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="safe-bottom-nav fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-slate-200/90 bg-white/95 px-2 pt-1.5 backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
            activeTab === 'dashboard'
              ? 'text-indigo-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <LayoutDashboard className="h-5 w-5" />
          <span>Dashboard</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('roadmap')}
          className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
            activeTab === 'roadmap'
              ? 'text-indigo-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Map className="h-5 w-5" />
          <span>Roadmap</span>
          {activeRoadmap && (
            <span className="absolute top-1 right-4 rounded-full bg-indigo-600 px-1.5 text-[9px] font-extrabold text-white">
              H{activeRoadmap.currentDay}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('habits')}
          className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
            activeTab === 'habits'
              ? 'text-emerald-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <HeartHandshake className="h-5 w-5" />
          <span>Kebiasaan</span>
        </button>

        <button
          type="button"
          onClick={() => setShowSyncModal(true)}
          className="flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold text-slate-500 transition hover:text-indigo-600"
        >
          <Smartphone className="h-5 w-5" />
          <span>Sync Device</span>
        </button>
      </nav>

      <footer className="hidden border-t border-slate-200/70 bg-white py-4 md:block">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <span>
            Game of Life • Dioptimalkan untuk Poco X6 Pro, Xiaomi Pad 8 &amp; Desktop
          </span>
          {!showConfirmResetModal ? (
            <button
              type="button"
              onClick={() => setShowConfirmResetModal(true)}
              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-600"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-rose-600">
                Yakin reset seluruh data?
              </span>
              <button
                type="button"
                onClick={handleResetAllData}
                className="rounded bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white"
              >
                Ya, Reset
              </button>
              <button
                type="button"
                onClick={() => setShowConfirmResetModal(false)}
                className="rounded border border-slate-200 px-2 py-0.5 text-[11px] text-slate-600"
              >
                Batal
              </button>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
