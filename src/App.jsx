import React, { useState, useEffect, useCallback } from 'react';
import { Gamepad2, Calendar, Sparkles, Flame, AlertTriangle, CheckCircle2 } from 'lucide-react';
import EndGoalCard from './components/EndGoalCard';
import PlayerStatsSection from './components/PlayerStatsSection';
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
  formatDisplayDate,
} from './utils/gamification';

export default function App() {
  const [gameState, setGameState] = useState(() => loadStateFromStorage());
  const [banner, setBanner] = useState(null);

  // Sync every state update to localStorage
  useEffect(() => {
    saveStateToStorage(gameState);
  }, [gameState]);

  // Auto-dismiss feedback banner after 4.5 seconds
  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => setBanner(null), 4500);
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
    }));
    setBanner({
      tone: 'indigo',
      title: 'Tujuan Akhir Diperbarui',
      message: `End Goal aktif telah disimpan ke localStorage.`,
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
          tone: event.leveledUp ? 'violet' : event.strikeIncremented ? 'amber' : 'emerald',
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

  const handleAddQuest = useCallback(({ title, xp, category }) => {
    const newQuest = {
      id: `quest-${Date.now()}`,
      title,
      xp: Number(xp),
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
      message: `"${title}" (+${xp} XP) berhasil ditambahkan ke daftar misi harian.`,
    });
  }, []);

  const handleDeleteQuest = useCallback((questId) => {
    setGameState((prev) => ({
      ...prev,
      quests: prev.quests.filter((q) => q.id !== questId),
    }));
  }, []);

  const handleSimulateNextDay = useCallback((daysToAdvance = 1) => {
    setGameState((prev) => {
      const { nextState, streakReset, previousStreak } = advanceToNextDay(
        prev,
        daysToAdvance
      );

      if (streakReset) {
        setBanner({
          tone: 'rose',
          title: 'Daily Strike Reset ke 0!',
          message: `Melewati lebih dari 1 hari tanpa menyelesaikan misi (streak sebelumnya: ${previousStreak} hari). Selesaikan misi hari ini untuk memulai streak baru!`,
        });
      } else {
        setBanner({
          tone: 'indigo',
          title: `Berpindah ke ${formatDisplayDate(nextState.currentDate)}`,
          message:
            nextState.dailyStrike > 0
              ? `Semua misi harian telah di-reset. Selesaikan minimal 1 misi hari ini untuk melanjutkan streak ${nextState.dailyStrike} harimu!`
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
      message: 'Seluruh progres di localStorage telah dikembalikan ke kondisi awal MVP.',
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
                  MVP Tahap 1
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Personal Gamification Dashboard • LocalStorage Persistence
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

        {/* 3. Daily Quests List */}
        <DailyQuestsSection
          quests={gameState.quests}
          onToggleQuest={handleToggleQuest}
          onDeleteQuest={handleDeleteQuest}
          hasStrikeToday={hasStrikeToday}
        />

        {/* 4. Dev / Testing Controls */}
        <DevTestingControls
          currentDate={gameState.currentDate}
          onAddQuest={handleAddQuest}
          onSimulateNextDay={handleSimulateNextDay}
          onResetAllData={handleResetAllData}
        />
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-slate-200/70 bg-white py-4 text-center text-xs text-slate-400">
        Game of Life MVP Tahap 1 • React (Vite) + Tailwind CSS • Disimpan otomatis di browser (localStorage)
      </footer>
    </div>
  );
}
