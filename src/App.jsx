import React, { useState, useEffect, useCallback } from 'react';
import {
  Gamepad2,
  Calendar,
  Sparkles,
  Flame,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import EndGoalCard from './components/EndGoalCard';
import PlayerStatsSection from './components/PlayerStatsSection';
import SmartRoadmapPlanner from './components/SmartRoadmapPlanner';
import DailyQuestsSection from './components/DailyQuestsSection';
import DevTestingControls from './components/DevTestingControls';
import {
  loadStateFromStorage,
  saveStateToStorage,
  getInitialState,
  calculateXpStats,
  hasEarnedStrikeToday,
  toggleQuestCompletion,
  advanceToNextDay,
  applyRoadmapToState,
  formatDisplayDate,
} from './utils/gamification';

export default function App() {
  const [gameState, setGameState] = useState(() => loadStateFromStorage());
  const [banner, setBanner] = useState(null);

  // Sync every state update to localStorage
  useEffect(() => {
    saveStateToStorage(gameState);
  }, [gameState]);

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
      message: `${newRoadmap.generatorMessage} Dimulai dari Hari ke-1 (${newRoadmap.milestones.length} Anak Tangga).`,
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

  const handleAddQuest = useCallback(
    ({ title, xp, estimatedMinutes, category }) => {
      const newQuest = {
        id: `quest-${Date.now()}`,
        title,
        xp: Number(xp),
        estimatedMinutes: Number(estimatedMinutes) || 30,
        category: category || 'Custom',
        completed: false,
        completedAt: null,
      };

      setGameState((prev) => ({
        ...prev,
        quests: [...prev.quests, newQuest],
      }));

      setBanner({
        tone: 'indigo',
        title: 'Misi Baru Ditambahkan',
        message: `"${title}" (${newQuest.estimatedMinutes} menit • +${xp} XP) berhasil ditambahkan ke daftar misi hari ini.`,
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

  const handleSimulateNextDay = useCallback((daysToAdvance = 1) => {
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
          message: `Melewati lebih dari 1 hari aktif tanpa menyelesaikan misi (streak sebelumnya: ${previousStreak} hari). Selesaikan misi hari ini untuk memulai streak baru!`,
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
              ? `Misi hari ini telah dimuat dari localStorage (0 pemanggilan API). Selesaikan minimal 1 misi untuk melanjutkan streak ${nextState.dailyStrike} harimu!`
              : 'Hari baru dimulai. Selesaikan misi pertamamu hari ini untuk mendapatkan +1 Daily Strike!',
        });
      }

      return nextState;
    });
  }, []);

  const handleResetAllData = useCallback(() => {
    const freshState = getInitialState();
    setGameState(freshState);
    setBanner({
      tone: 'slate',
      title: 'Data Berhasil Di-reset',
      message: 'Seluruh progres di localStorage telah dikembalikan ke kondisi awal.',
    });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                  Game of Life
                </h1>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700 ring-1 ring-indigo-200/60">
                  Smart Roadmap Planner
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Personal Gamification &amp; Adaptive Study Planner • LocalStorage Persistence
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 sm:flex">
              <Calendar className="h-3.5 w-3.5 text-indigo-600" />
              <span>{formatDisplayDate(gameState.currentDate)}</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm">
              <span>Lv. {xpStats.level}</span>
              <span className="text-indigo-200">•</span>
              <span>{xpStats.totalXp} XP</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Dashboard Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Dynamic Feedback Toast / Banner */}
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

        {/* 1. End Goal Section */}
        <EndGoalCard
          endGoal={gameState.endGoal}
          onUpdateEndGoal={handleUpdateEndGoal}
        />

        {/* 2. Player Stats & Daily Strike */}
        <PlayerStatsSection
          xpStats={xpStats}
          dailyStrike={gameState.dailyStrike}
          hasStrikeToday={hasStrikeToday}
          lastStrikeDate={gameState.lastStrikeDate}
          currentDate={gameState.currentDate}
        />

        {/* 3. Smart Roadmap, Time & Duration Planner */}
        <SmartRoadmapPlanner
          endGoal={gameState.endGoal}
          currentDate={gameState.currentDate}
          roadmap={gameState.roadmap}
          onApplyRoadmap={handleApplyRoadmap}
          onAdvanceDay={() => handleSimulateNextDay(1)}
          onUpdateRoadmapMilestones={handleUpdateRoadmapMilestones}
        />

        {/* 4. Daily Quests List (Current Day Quests + Rest Day handling) */}
        <DailyQuestsSection
          quests={gameState.quests}
          onToggleQuest={handleToggleQuest}
          onDeleteQuest={handleDeleteQuest}
          hasStrikeToday={hasStrikeToday}
          roadmap={gameState.roadmap}
          onAdvanceDay={() => handleSimulateNextDay(1)}
        />

        {/* 5. Dev / Testing Controls */}
        <DevTestingControls
          currentDate={gameState.currentDate}
          onAddQuest={handleAddQuest}
          onSimulateNextDay={handleSimulateNextDay}
          onResetAllData={handleResetAllData}
        />
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-slate-200/70 bg-white py-4 text-center text-xs text-slate-400">
        Game of Life • Smart Roadmap, Time &amp; Duration Planner • React (Vite) + Tailwind CSS • LocalStorage Persistence
      </footer>
    </div>
  );
}
