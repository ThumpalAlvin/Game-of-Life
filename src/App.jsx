import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Key,
  X,
  RotateCcw,
  Download,
  Columns,
} from 'lucide-react';
import PlayerStatsSection from './components/PlayerStatsSection';
import SmartRoadmapPlanner from './components/SmartRoadmapPlanner';
import DailyQuestsSection from './components/DailyQuestsSection';
import GoodHabitsSection from './components/GoodHabitsSection';
import SyncBackupModal from './components/SyncBackupModal';
import {
  IconScrollBook,
  IconCompassMap,
  IconPotionChalice,
  IconSanctuarySync,
  IconSunParchment,
  IconMoonTavern,
  IconCrossedSwords,
  IconLanternFlame,
  IconCrownRank,
} from './components/RpgIcons';
import {
  loadStateFromStorage,
  saveStateToStorage,
  getInitialState,
  calculateXpStats,
  getAdventurerRank,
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
import {
  getCloudSyncConfig,
  isCloudSyncConfigured,
  syncProgressWithCloud,
} from './utils/syncManager';

const THEME_STORAGE_KEY = 'game_of_life_rpg_theme_v1';

export default function App() {
  const [gameState, setGameState] = useState(() => loadStateFromStorage());
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'roadmap' | 'habits'
  const [banner, setBanner] = useState(null);

  // Dual Mode Theme: 'tavern-dark' (Default) | 'parchment-light'
  const [themeMode, setThemeMode] = useState(() => {
    try {
      return (
        window.localStorage.getItem(THEME_STORAGE_KEY) || 'tavern-dark'
      );
    } catch {
      return 'tavern-dark';
    }
  });

  // Mobile Quick-Subtab Switcher on Dashboard ('quests' | 'rituals') so Poco X6 Pro users don't scroll endlessly
  const [mobileJournalPane, setMobileJournalPane] = useState('quests');

  // Floating +XP Shimmer Toast
  const [floatingXp, setFloatingXp] = useState(null);

  // Xiaomi Pad 8 Tablet Landscape Split-View Toggle
  const [tabletSplitView, setTabletSplitView] = useState(true);

  // Android PWA Install Prompt
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState(null);

  // Gemini API Key Pop-up Modal State
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [apiKeyInfo, setApiKeyInfo] = useState(() => getConfiguredApiKey());
  const [apiKeyInput, setApiKeyInput] = useState(() =>
    getConfiguredApiKey().source === 'localStorage'
      ? getConfiguredApiKey().apiKey
      : ''
  );

  // Cross-Device Sync & Backup Modal State
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [showConfirmResetModal, setShowConfirmResetModal] = useState(false);
  const hasRunOnLoadSync = useRef(false);

  // Apply Dual Mode theme attribute to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeMode);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    } catch {
      // ignore storage errors
    }
  }, [themeMode]);

  // Sync every state update to localStorage (primary local cache)
  useEffect(() => {
    saveStateToStorage(gameState);
  }, [gameState]);

  // Controlled 1x on-load Cloud Sync (only if user enabled syncOnLoad & configured Cloud credentials; no background polling!)
  useEffect(() => {
    if (hasRunOnLoadSync.current) return;
    hasRunOnLoadSync.current = true;

    const cfg = getCloudSyncConfig();
    if (!cfg.syncOnLoad || !isCloudSyncConfigured(cfg)) return;

    syncProgressWithCloud({
      localState: gameState,
      config: cfg,
      direction: 'auto',
    })
      .then((res) => {
        if (res.action === 'pulled' && res.syncedState) {
          setGameState(res.syncedState);
          setBanner({
            tone: 'emerald',
            title: 'Sanctuary Cloud Sync Berhasil',
            message: res.message,
          });
        }
      })
      .catch(() => {
        // Keep localStorage cache seamlessly if offline
      });
  }, []);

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

  // Auto-clear floating XP shimmer
  useEffect(() => {
    if (!floatingXp) return;
    const timer = setTimeout(() => setFloatingXp(null), 2200);
    return () => clearTimeout(timer);
  }, [floatingXp]);

  const xpStats = calculateXpStats(gameState.totalXp);
  const rank = getAdventurerRank(xpStats.level);
  const hasStrikeToday = hasEarnedStrikeToday(
    gameState.lastStrikeDate,
    gameState.currentDate
  );

  const toggleThemeMode = () => {
    setThemeMode((prev) =>
      prev === 'tavern-dark' ? 'parchment-light' : 'tavern-dark'
    );
  };

  const triggerFloatingXp = (xpAmount, label, leveledUp = false, newLevel = null) => {
    setFloatingXp({
      id: Date.now(),
      xpAmount,
      label,
      leveledUp,
      newLevel,
    });
  };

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

  // Apply validated imported or cloud-synced state
  const handleApplySyncedState = useCallback((newState, customMessage) => {
    saveStateToStorage(newState);
    setGameState(newState);
    setBanner({
      tone: 'emerald',
      title: 'Progress Berhasil Disinkronkan!',
      message:
        customMessage ||
        `Progress Level ${calculateXpStats(newState.totalXp).level} (${newState.totalXp} XP) berhasil dimuat ke localStorage.`,
    });
  }, []);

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
          ? 'Rune Gemini AI Key Disimpan!'
          : 'Gemini API Key Dihapus',
      message:
        updatedInfo.source !== 'none'
          ? 'Sekarang kamu bisa menempa kurikulum konkret jangka panjang dengan Gemini AI.'
          : 'Aplikasi kembali menggunakan mode Local Smart Fallback.',
    });
  };

  const handleUpdateEndGoal = useCallback((updatedGoal) => {
    const nowIso = new Date().toISOString();
    setGameState((prev) => ({
      ...prev,
      updatedAt: nowIso,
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
      tone: 'amber',
      title: 'Sumpah Grand Quest Diperbarui',
      message: 'Tujuan Akhir aktif telah disegel ke dalam jurnal.',
    });
  }, []);

  const handleApplyRoadmap = useCallback((newRoadmap) => {
    setGameState((prev) => applyRoadmapToState(prev, newRoadmap));
    setBanner({
      tone: 'emerald',
      title: `Kronik Kampanye (${newRoadmap.durationDays} Hari) Berhasil Ditempa!`,
      message: `${newRoadmap.generatorMessage} Misi Hari ke-1 sudah siap di Jurnal.`,
    });
  }, []);

  const handleUpdateRoadmapMilestones = useCallback((updatedMilestones) => {
    const nowIso = new Date().toISOString();
    setGameState((prev) => {
      if (!prev.roadmap) return prev;
      return {
        ...prev,
        updatedAt: nowIso,
        roadmap: {
          ...prev.roadmap,
          milestones: updatedMilestones,
        },
      };
    });
    setBanner({
      tone: 'amber',
      title: 'Babak Kampanye (Milestones) Diperbarui',
      message: 'Perubahan daftar dan rentang hari babak telah disimpan.',
    });
  }, []);

  const handleToggleQuest = useCallback((questId) => {
    setGameState((prev) => {
      const { nextState, event } = toggleQuestCompletion(prev, questId);

      if (event?.type === 'QUEST_COMPLETED') {
        const parts = [`+${event.xpGained} XP dari "${event.questTitle}".`];
        if (event.strikeIncremented) {
          parts.push(`Api Streak menyala menjadi ${event.newStrike} hari!`);
        }
        if (event.leveledUp) {
          const newRank = getAdventurerRank(event.newLevel);
          parts.push(
            `Naik ke Level ${event.newLevel} (${newRank.title})!`
          );
        }

        triggerFloatingXp(
          event.xpGained,
          event.questTitle,
          event.leveledUp,
          event.newLevel
        );

        setBanner({
          tone: event.leveledUp
            ? 'violet'
            : event.strikeIncremented
            ? 'amber'
            : 'emerald',
          title: event.leveledUp
            ? `LEVEL UP! Level ${event.newLevel} • ${getAdventurerRank(event.newLevel).title}`
            : event.strikeIncremented
            ? `Lentera Streak +1 (${event.newStrike} Hari Beruntun!)`
            : 'Misi Selesai Disegel!',
          message: parts.join(' '),
        });
      } else if (event?.type === 'QUEST_UNCHECKED') {
        setBanner({
          tone: 'slate',
          title: 'Segel Misi Dibuka Kembali',
          message: `-${event.xpLost} XP dikurangi karena "${event.questTitle}" dibatalkan.`,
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
        updatedAt: new Date().toISOString(),
        quests: [...prev.quests, newQuest],
      }));

      setBanner({
        tone: 'amber',
        title: 'Kontrak Misi Ditambahkan',
        message: `"${title}" (${newQuest.estimatedMinutes} menit • +${xp} XP) telah ditulis ke jurnal.`,
      });
    },
    []
  );

  const handleDeleteQuest = useCallback((questId) => {
    setGameState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      quests: prev.quests.filter((q) => q.id !== questId),
    }));
  }, []);

  const handleToggleHabit = useCallback((habitId) => {
    setGameState((prev) => {
      const { nextState, event } = toggleHabitCompletion(prev, habitId);

      if (event?.type === 'HABIT_COMPLETED') {
        const parts = [
          `+${event.xpGained} XP dari ritual "${event.habitTitle}" (Streak: ${event.habitStreak} hari).`,
        ];
        if (event.strikeIncremented) {
          parts.push(`Api Streak bertambah menjadi ${event.newStrike} hari!`);
        }
        if (event.leveledUp) {
          parts.push(`Selamat! Kamu naik ke Level ${event.newLevel}!`);
        }

        triggerFloatingXp(
          event.xpGained,
          event.habitTitle,
          event.leveledUp,
          event.newLevel
        );

        setBanner({
          tone: event.leveledUp
            ? 'violet'
            : event.strikeIncremented
            ? 'amber'
            : 'emerald',
          title: event.leveledUp
            ? `LEVEL UP! Level ${event.newLevel} • ${getAdventurerRank(event.newLevel).title}`
            : `Ritual Kebiasaan Selesai! (+${event.xpGained} XP)`,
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
      updatedAt: new Date().toISOString(),
      habits: [...(prev.habits || []), newHabit],
    }));

    setBanner({
      tone: 'emerald',
      title: 'Ritual Kebiasaan Baru Ditambahkan',
      message: `"${title}" (+${newHabit.xp} XP/hari) siap dibangun secara konsisten.`,
    });
  }, []);

  const handleAddMultipleHabits = useCallback((newHabits) => {
    setGameState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      habits: [...(prev.habits || []), ...newHabits],
    }));
    setBanner({
      tone: 'emerald',
      title: `${newHabits.length} Ritual Kebiasaan dari AI Ditambahkan!`,
      message: 'Rekomendasi ritual harian telah masuk ke jurnalmu.',
    });
  }, []);

  const handleDeleteHabit = useCallback((habitId) => {
    setGameState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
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
        ? ` (Hari ke-${nextState.roadmap.currentDay} / ${nextState.roadmap.durationDays})`
        : '';

      if (streakReset) {
        setBanner({
          tone: 'rose',
          title: 'Api Streak Padam (Reset ke 0)',
          message: `Melewati lebih dari 1 hari aktif tanpa menyelesaikan misi/ritual (streak sebelumnya: ${previousStreak} hari).`,
        });
      } else if (protectedByRestDay) {
        setBanner({
          tone: 'emerald',
          title: `Beranjak dari Sanctuary Rest Day ke ${formatDisplayDate(nextState.currentDate)}${roadmapDayLabel}`,
          message: `Api Streak kamu (${nextState.dailyStrike} hari) tetap menyala aman!`,
        });
      } else {
        setBanner({
          tone: 'amber',
          title: `Fajar Baru: ${formatDisplayDate(nextState.currentDate)}${roadmapDayLabel}`,
          message:
            nextState.dailyStrike > 0
              ? `Lembar misi hari ini telah dibuka (0 Token). Selesaikan minimal 1 aktivitas untuk menjaga streak ${nextState.dailyStrike} harimu!`
              : 'Lembar hari baru dibuka. Selesaikan misi pertamamu untuk menyalakan Api Streak!',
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
      title: 'Jurnal Berhasil Di-reset',
      message: 'Seluruh progres di localStorage telah dikembalikan ke lembar awal.',
    });
  }, []);

  const activeRoadmap = gameState.roadmap;
  const currentRoadmapDayObj =
    activeRoadmap && Array.isArray(activeRoadmap.days)
      ? activeRoadmap.days.find(
          (d) => Number(d.dayNumber) === Number(activeRoadmap.currentDay)
        )
      : null;

  const completedQuestsCount = (gameState.quests || []).filter(
    (q) => q.completed
  ).length;
  const totalQuestsCount = (gameState.quests || []).length;
  const completedHabitsCount = (gameState.habits || []).filter(
    (h) => h.completedToday
  ).length;
  const totalHabitsCount = (gameState.habits || []).length;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Floating +XP Shimmer Toast */}
      {floatingXp && (
        <div
          key={floatingXp.id}
          className="animate-float-xp pointer-events-none fixed bottom-20 right-5 z-50 flex items-center gap-2.5 rounded-2xl border border-amber-300/70 bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-500 px-4 py-2.5 text-slate-950 shadow-[0_0_30px_rgba(245,158,11,0.65)] sm:bottom-8 sm:right-8"
        >
          <IconCrownRank className="h-5 w-5 shrink-0 text-slate-950" />
          <div>
            <p className="font-rpg-serif text-xs font-extrabold uppercase tracking-wider">
              {floatingXp.leveledUp
                ? `LEVEL UP! LV.${floatingXp.newLevel} • +${floatingXp.xpAmount} XP`
                : `+${floatingXp.xpAmount} SOUL XP`}
            </p>
            <p className="max-w-[220px] truncate text-[11px] font-bold opacity-85">
              {floatingXp.label}
            </p>
          </div>
        </div>
      )}

      {/* Top Adventurer Guild Navbar */}
      <header
        style={{ backgroundColor: 'var(--bg-nav)' }}
        className="sticky top-0 z-30 border-b border-[var(--border-ornate)] backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-3 sm:px-6 lg:px-8">
          {/* Brand Crest & Title */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/50 bg-gradient-to-br from-amber-500/25 to-amber-900/40 text-amber-400 shadow-inner">
              <IconScrollBook className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-rpg-serif text-sm font-bold tracking-wider text-[var(--text-primary)] sm:text-base">
                Game of Life
              </h1>
              <p className="text-[10px] font-medium text-[var(--text-muted)] sm:text-[11px]">
                {formatDisplayDate(gameState.currentDate)}
              </p>
            </div>
          </div>

          {/* Center Navigation Tabs (Xiaomi Pad 8 & Laptop) */}
          <nav
            aria-label="Tablet and Desktop Navigation"
            className="rpg-surface-inset hidden items-center gap-1 rounded-xl p-1 md:flex"
          >
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                activeTab === 'dashboard'
                  ? 'rpg-btn-gold'
                  : 'text-[var(--text-secondary)] hover:text-amber-400'
              }`}
            >
              <IconScrollBook className="h-3.5 w-3.5" />
              <span>Jurnal Petualang</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('roadmap')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                activeTab === 'roadmap'
                  ? 'rpg-btn-gold'
                  : 'text-[var(--text-secondary)] hover:text-amber-400'
              }`}
            >
              <IconCompassMap className="h-3.5 w-3.5" />
              <span>Kronik Peta (Roadmap)</span>
              {activeRoadmap && (
                <span className="rounded-full border border-amber-300/40 bg-black/30 px-1.5 py-0.2 text-[10px] font-extrabold text-amber-200">
                  H-{activeRoadmap.currentDay}/{activeRoadmap.durationDays}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('habits')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                activeTab === 'habits'
                  ? 'rpg-btn-gold'
                  : 'text-[var(--text-secondary)] hover:text-amber-400'
              }`}
            >
              <IconPotionChalice className="h-3.5 w-3.5" />
              <span>Ritual Kebiasaan</span>
            </button>
          </nav>

          {/* Right Quick Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {deferredInstallPrompt && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/30"
                title="Install aplikasi di Poco X6 Pro / Xiaomi Pad 8"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Install App</span>
              </button>
            )}

            {/* Theme Mode Toggle: Tavern Dark <-> Parchment Light */}
            <button
              type="button"
              onClick={toggleThemeMode}
              className="rpg-surface-inset inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold text-amber-400 transition hover:border-amber-500/50"
              title={
                themeMode === 'tavern-dark'
                  ? 'Ganti ke Mode Terang Kertas Perkamen (Parchment Light)'
                  : 'Ganti ke Mode Gelap Kedai Lentera (Tavern Dark)'
              }
            >
              {themeMode === 'tavern-dark' ? (
                <>
                  <IconSunParchment className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">Parchment</span>
                </>
              ) : (
                <>
                  <IconMoonTavern className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">Tavern</span>
                </>
              )}
            </button>

            {activeTab === 'dashboard' && (
              <button
                type="button"
                onClick={() => setTabletSplitView((prev) => !prev)}
                className="rpg-surface-inset hidden items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-amber-500/50 lg:inline-flex"
                title="Ubah tampilan 2 Kolom (Xiaomi Pad 8 Landscape) atau 1 Kolom"
              >
                <Columns className="h-3.5 w-3.5 text-amber-400" />
                <span>{tabletSplitView ? '2 Kolom' : '1 Kolom'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSyncModal(true)}
              className="rpg-surface-inset inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold text-[var(--text-primary)] transition hover:border-amber-500/50 hover:text-amber-400"
              title="Sanctuary Sync — Export/Import JSON & Cloud Sync Supabase"
            >
              <IconSanctuarySync className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">Sync Progress</span>
            </button>

            <button
              type="button"
              onClick={() => setShowApiKeyModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                apiKeyInfo.source !== 'none'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-[var(--border-ornate)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:border-amber-500/50'
              }`}
              title="Atur Gemini API Key"
            >
              <Key className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {apiKeyInfo.source !== 'none' ? 'AI Aktif' : 'AI Key'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Modular Cross-Device Sync & Backup Modal */}
      <SyncBackupModal
        isOpen={showSyncModal}
        onClose={() => setShowSyncModal(false)}
        gameState={gameState}
        onApplySyncedState={handleApplySyncedState}
        onNotify={setBanner}
      />

      {/* Pop-up Modal: Gemini API Key Configuration */}
      {showApiKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="rpg-surface w-full max-w-md rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-[var(--border-ornate)] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-400">
                  <Key className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-rpg-serif text-sm font-bold text-[var(--text-primary)]">
                    Kunci Arkana Gemini AI
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Disimpan aman hanya di localStorage perangkat ini
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowApiKeyModal(false)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:text-amber-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveApiKeyModal} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[var(--text-secondary)]">
                  Masukkan Gemini API Key (Google AI Studio)
                </label>
                <input
                  type="password"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="AIzaSy..."
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] outline-none focus:border-amber-500"
                  autoFocus
                />
                <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                  Digunakan saat menekan tombol Tempa Jadwal untuk menyusun Objective, 2–4 Steps, dan Key Concepts secara otomatis.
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
                    className="mr-auto text-xs font-semibold text-rose-400 hover:underline"
                  >
                    Hapus Key
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowApiKeyModal(false)}
                  className="rounded-xl border border-[var(--border-ornate)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rpg-btn-gold rounded-xl px-4 py-2 text-xs font-bold"
                >
                  Simpan Kunci AI
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-3.5 pt-5 pb-24 sm:space-y-6 sm:px-6 sm:py-6 md:pb-10 lg:px-8">
        {/* Feedback Banner */}
        {banner && (
          <div
            role="status"
            className={`rpg-surface flex items-start justify-between gap-3 rounded-2xl p-4 transition-all ${
              banner.tone === 'rose'
                ? 'border-rose-500/50'
                : banner.tone === 'emerald'
                ? 'border-emerald-500/50'
                : 'border-amber-500/60'
            }`}
          >
            <div className="flex items-start gap-3">
              {banner.tone === 'rose' ? (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              ) : banner.tone === 'amber' || banner.tone === 'violet' ? (
                <IconLanternFlame className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              )}
              <div>
                <p className="font-rpg-serif text-xs font-bold text-[var(--text-primary)] sm:text-sm">
                  {banner.title}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {banner.message}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="rounded-lg px-2 py-1 text-xs font-semibold text-[var(--text-muted)] hover:text-amber-400"
            >
              Tutup
            </button>
          </div>
        )}

        {/* TAB 1: ADVENTURER JOURNAL DASHBOARD */}
        {activeTab === 'dashboard' && (
          <>
            {/* Unified Adventurer Hero Banner (Rank, Level, Gold XP Bar, Flame Streak, & Grand Quest) */}
            <PlayerStatsSection
              xpStats={xpStats}
              dailyStrike={gameState.dailyStrike}
              hasStrikeToday={hasStrikeToday}
              lastStrikeDate={gameState.lastStrikeDate}
              currentDate={gameState.currentDate}
              endGoal={gameState.endGoal}
              onUpdateEndGoal={handleUpdateEndGoal}
              roadmap={gameState.roadmap}
              currentRoadmapDayObj={currentRoadmapDayObj}
              onOpenRoadmapTab={() => setActiveTab('roadmap')}
              onAdvanceDay={() => handleAdvanceNextDay(1)}
            />

            {/* Mobile Quick-Subtab Switcher (Poco X6 Pro Portrait) */}
            <div className="rpg-surface-inset flex items-center gap-1.5 rounded-xl p-1.5 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileJournalPane('quests')}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition ${
                  mobileJournalPane === 'quests'
                    ? 'rpg-btn-gold'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <IconCrossedSwords className="h-3.5 w-3.5" />
                <span>
                  Lembar Misi ({completedQuestsCount}/{totalQuestsCount})
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMobileJournalPane('rituals')}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition ${
                  mobileJournalPane === 'rituals'
                    ? 'rpg-btn-gold'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <IconPotionChalice className="h-3.5 w-3.5" />
                <span>
                  Ritual &amp; Babak ({completedHabitsCount}/{totalHabitsCount})
                </span>
              </button>
            </div>

            {/* Clean 2-Column Journal Layout */}
            <div
              className={
                tabletSplitView
                  ? 'grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start'
                  : 'space-y-6'
              }
            >
              <div
                className={`${tabletSplitView ? 'lg:col-span-7' : ''} ${
                  mobileJournalPane === 'quests' ? 'block' : 'hidden lg:block'
                }`}
              >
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

              <div
                className={`${tabletSplitView ? 'lg:col-span-5' : ''} ${
                  mobileJournalPane === 'rituals' ? 'block' : 'hidden lg:block'
                }`}
              >
                <GoodHabitsSection
                  habits={gameState.habits}
                  endGoalTitle={gameState.endGoal?.title}
                  onToggleHabit={handleToggleHabit}
                  onAddHabit={handleAddHabit}
                  onAddMultipleHabits={handleAddMultipleHabits}
                  onDeleteHabit={handleDeleteHabit}
                  onOpenApiKeyModal={() => setShowApiKeyModal(true)}
                  roadmap={gameState.roadmap}
                  onOpenRoadmapTab={() => setActiveTab('roadmap')}
                />
              </div>
            </div>
          </>
        )}

        {/* TAB 2: CAMPAIGN CHRONICLE (SMART ROADMAP & PLANNER) */}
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

        {/* TAB 3: DAILY RITUALS (GOOD HABITS) */}
        {activeTab === 'habits' && (
          <GoodHabitsSection
            habits={gameState.habits}
            endGoalTitle={gameState.endGoal?.title}
            onToggleHabit={handleToggleHabit}
            onAddHabit={handleAddHabit}
            onAddMultipleHabits={handleAddMultipleHabits}
            onDeleteHabit={handleDeleteHabit}
            onOpenApiKeyModal={() => setShowApiKeyModal(true)}
            roadmap={gameState.roadmap}
            onOpenRoadmapTab={() => setActiveTab('roadmap')}
          />
        )}
      </main>

      {/* POCO X6 PRO MOBILE BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Mobile Bottom Navigation"
        style={{ backgroundColor: 'var(--bg-nav)' }}
        className="safe-bottom-nav fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-[var(--border-ornate)] px-2 pt-1.5 backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
            activeTab === 'dashboard'
              ? 'text-amber-400'
              : 'text-[var(--text-muted)]'
          }`}
        >
          <IconScrollBook className="h-5 w-5" />
          <span>Jurnal</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('roadmap')}
          className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
            activeTab === 'roadmap'
              ? 'text-amber-400'
              : 'text-[var(--text-muted)]'
          }`}
        >
          <IconCompassMap className="h-5 w-5" />
          <span>Kronik Peta</span>
          {activeRoadmap && (
            <span className="absolute top-1 right-4 rounded-full bg-amber-500 px-1.5 text-[9px] font-extrabold text-slate-950">
              H{activeRoadmap.currentDay}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('habits')}
          className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
            activeTab === 'habits'
              ? 'text-amber-400'
              : 'text-[var(--text-muted)]'
          }`}
        >
          <IconPotionChalice className="h-5 w-5" />
          <span>Ritual</span>
        </button>

        <button
          type="button"
          onClick={() => setShowSyncModal(true)}
          className="flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold text-[var(--text-muted)] transition hover:text-amber-400"
        >
          <IconSanctuarySync className="h-5 w-5" />
          <span>Sync</span>
        </button>
      </nav>

      <footer className="hidden border-t border-[var(--border-ornate)] py-4 md:block">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-[var(--text-muted)] sm:flex-row sm:px-6 lg:px-8">
          <span>
            Game of Life • Adventurer&apos;s Quest Book ({rank.title} • Lv.{xpStats.level})
          </span>
          {!showConfirmResetModal ? (
            <button
              type="button"
              onClick={() => setShowConfirmResetModal(true)}
              className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-rose-400"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Jurnal
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-rose-400">
                Yakin reset seluruh data jurnal?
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
                className="rounded border border-[var(--border-ornate)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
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
