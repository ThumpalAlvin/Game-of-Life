import React, { useState } from 'react';
import {
  Download,
  Upload,
  Copy,
  Cloud,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  X,
  Clock,
  ShieldCheck,
  ArrowUpCircle,
  ArrowDownCircle,
} from 'lucide-react';
import {
  downloadProgressJson,
  createExportBundle,
  validateAndParseProgressJson,
  buildStateSummary,
  compareSyncTimestamps,
  formatSyncTimestamp,
  getCloudSyncConfig,
  saveCloudSyncConfig,
  isCloudSyncConfigured,
  syncProgressWithCloud,
  fetchCloudSnapshot,
} from '../utils/syncManager';
import { IconSanctuarySync } from './RpgIcons';

export default function SyncBackupModal({
  isOpen,
  onClose,
  gameState,
  onApplySyncedState,
  onNotify,
}) {
  const [modeTab, setModeTab] = useState('local'); // 'local' | 'cloud'
  const [rawJsonInput, setRawJsonInput] = useState('');
  const [validationError, setValidationError] = useState('');

  // Pending validated state waiting for user's explicit overwrite confirmation
  const [pendingOverwrite, setPendingOverwrite] = useState(null);

  // Cloud Sync Configuration State
  const [cloudConfig, setCloudConfig] = useState(() => getCloudSyncConfig());
  const [isSyncing, setIsSyncing] = useState(false);
  const [cloudStatusMsg, setCloudStatusMsg] = useState(null);

  if (!isOpen) return null;

  const localSummary = buildStateSummary(gameState);

  // 1. Export Progress (.json)
  const handleExportFile = () => {
    downloadProgressJson(gameState);
    if (onNotify) {
      onNotify({
        tone: 'emerald',
        title: 'Export Progress (.json) Berhasil!',
        message:
          'Gulungan backup JSON telah diunduh. Kamu bisa mengimpornya di perangkat lain.',
      });
    }
  };

  const handleCopyJsonClipboard = async () => {
    try {
      const bundle = createExportBundle(gameState);
      await navigator.clipboard.writeText(JSON.stringify(bundle));
      if (onNotify) {
        onNotify({
          tone: 'emerald',
          title: 'JSON Progress Disalin ke Clipboard!',
          message:
            'Kirim teks JSON ini ke HP/Tablet/Laptop lain untuk di-import.',
        });
      }
    } catch {
      setValidationError(
        'Gagal menyalin otomatis. Gunakan tombol Export Progress (.json).'
      );
    }
  };

  // 2. Validate & Stage Import Progress (.json) for Confirmation
  const stageJsonForConfirmation = (
    rawInput,
    sourceLabel = 'File JSON Lokal'
  ) => {
    setValidationError('');
    const result = validateAndParseProgressJson(rawInput);
    if (!result.valid || !result.normalizedState) {
      setValidationError(result.error || 'Format JSON tidak valid.');
      setPendingOverwrite(null);
      return;
    }

    const timeComparison = compareSyncTimestamps(
      gameState,
      result.normalizedState
    );
    setPendingOverwrite({
      sourceLabel,
      state: result.normalizedState,
      summary: result.summary,
      timeComparison,
    });
  };

  const handleFileInputChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      stageJsonForConfirmation(text, `File: ${file.name}`);
    } catch {
      setValidationError('Gagal membaca file yang dipilih.');
    }
    e.target.value = '';
  };

  const handleConfirmOverwrite = () => {
    if (!pendingOverwrite?.state) return;
    onApplySyncedState(
      pendingOverwrite.state,
      `Progress dari ${pendingOverwrite.sourceLabel} berhasil dimuat ke localStorage!`
    );
    setPendingOverwrite(null);
    setRawJsonInput('');
    onClose();
  };

  // 3. Cloud Sync Handlers
  const handleUpdateCloudField = (field, value) => {
    const updated = saveCloudSyncConfig({ [field]: value });
    setCloudConfig(updated);
    setCloudStatusMsg(null);
  };

  const handleSmartCloudSync = async (direction = 'auto') => {
    setValidationError('');
    setCloudStatusMsg(null);

    if (!isCloudSyncConfigured(cloudConfig)) {
      setValidationError(
        'Mohon isi ID Profil/Pengguna serta URL Endpoint Cloud (Supabase atau Firebase) terlebih dahulu.'
      );
      return;
    }

    setIsSyncing(true);
    try {
      if (direction === 'pull') {
        const remoteBundle = await fetchCloudSnapshot(cloudConfig);
        if (!remoteBundle) {
          throw new Error(
            `Belum ada data di Cloud untuk ID Profil "${cloudConfig.profileId}".`
          );
        }
        stageJsonForConfirmation(
          remoteBundle,
          `Cloud (${cloudConfig.provider.toUpperCase()} • ID: ${
            cloudConfig.profileId
          })`
        );
        setIsSyncing(false);
        return;
      }

      const result = await syncProgressWithCloud({
        localState: gameState,
        config: cloudConfig,
        direction,
      });

      setCloudConfig(getCloudSyncConfig());
      setCloudStatusMsg({
        tone: 'emerald',
        text: result.message,
      });

      if (result.action === 'pulled') {
        onApplySyncedState(result.syncedState, result.message);
      } else if (onNotify) {
        onNotify({
          tone: 'emerald',
          title:
            result.action === 'pushed'
              ? 'Sanctuary Sync ke Cloud Berhasil!'
              : 'Progress Sudah Sinkron',
          message: result.message,
        });
      }
    } catch (err) {
      setValidationError(
        err.message || 'Gagal melakukan sinkronisasi dengan Cloud.'
      );
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cross-Device Sync and Backup"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3.5 backdrop-blur-xs sm:p-4"
    >
      <div className="rpg-surface max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-5 sm:p-6">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-ornate)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/50 bg-amber-500/15 text-amber-400">
              <IconSanctuarySync className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-rpg-serif text-base font-bold text-[var(--text-primary)] sm:text-lg">
                Sanctuary Vault — Cross-Device Sync &amp; Backup
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Sinkronkan Soul XP, Level, Api Streak, Ritual &amp; Kronik Peta di Laptop, Xiaomi Pad 8 &amp; Poco X6 Pro
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:text-amber-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Local Cache Timestamp Status Bar */}
        <div className="rpg-surface-inset mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <Clock className="h-3.5 w-3.5 text-amber-400" />
            <span>Segel Lokal Terakhir (updatedAt):</span>
            <strong className="font-bold text-[var(--text-primary)]">
              {formatSyncTimestamp(localSummary.updatedAt)}
            </strong>
          </div>
          <span className="rounded-md border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">
            Lv.{localSummary.level} • {localSummary.totalXp} XP •{' '}
            {localSummary.dailyStrike} Hari Streak
          </span>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="rpg-surface-inset mt-4 grid grid-cols-2 gap-1.5 rounded-xl p-1">
          <button
            type="button"
            onClick={() => {
              setModeTab('local');
              setValidationError('');
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              modeTab === 'local'
                ? 'rpg-btn-gold'
                : 'text-[var(--text-secondary)] hover:text-amber-400'
            }`}
          >
            <Download className="h-3.5 w-3.5" />
            <span>1. Export &amp; Import JSON Lokal</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setModeTab('cloud');
              setValidationError('');
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              modeTab === 'cloud'
                ? 'rpg-btn-gold'
                : 'text-[var(--text-secondary)] hover:text-amber-400'
            }`}
          >
            <Cloud className="h-3.5 w-3.5" />
            <span>2. Cloud Sync Ringan (Supabase/Firebase)</span>
          </button>
        </div>

        {/* Error Banner */}
        {validationError && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div className="flex-1 font-medium">{validationError}</div>
          </div>
        )}

        {/* Cloud Success Banner */}
        {cloudStatusMsg && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <div className="flex-1 font-medium">{cloudStatusMsg.text}</div>
          </div>
        )}

        {/* ====================================================================
            SAFE OVERWRITE CONFIRMATION DIALOG
            ==================================================================== */}
        {pendingOverwrite && (
          <div className="mt-4 rounded-2xl border-2 border-amber-500/70 bg-amber-500/10 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              <div className="flex-1">
                <h3 className="font-rpg-serif text-xs font-extrabold uppercase tracking-wider text-amber-300 sm:text-sm">
                  Konfirmasi Sebelum Menimpa Jurnal Lokal
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Format data dari{' '}
                  <strong className="text-[var(--text-primary)]">
                    {pendingOverwrite.sourceLabel}
                  </strong>{' '}
                  valid. Bandingkan ringkasan di bawah sebelum menimpa data di perangkat ini:
                </p>

                {pendingOverwrite.timeComparison.decision === 'local_newer' && (
                  <p className="mt-2 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-300">
                    ⚠️ Perhatian: Timestamp data lokal di perangkat ini LEBIH BARU daripada data yang akan di-import!
                  </p>
                )}

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Current Local Summary */}
                  <div className="rpg-surface-inset rounded-xl p-3 text-xs">
                    <p className="font-bold text-[var(--text-secondary)]">
                      💻 Jurnal Lokal Saat Ini (Akan Ditimpa)
                    </p>
                    <ul className="mt-1.5 space-y-1 text-[var(--text-secondary)]">
                      <li>
                        • Status:{' '}
                        <strong className="text-[var(--text-primary)]">
                          Level {localSummary.level}
                        </strong>{' '}
                        ({localSummary.totalXp} XP)
                      </li>
                      <li>
                        • Api Streak:{' '}
                        <strong className="text-[var(--text-primary)]">
                          {localSummary.dailyStrike} Hari
                        </strong>
                      </li>
                      <li>
                        • Kronik Peta:{' '}
                        <strong className="text-[var(--text-primary)]">
                          {localSummary.currentDay
                            ? `Hari ke-${localSummary.currentDay}/${localSummary.durationDays}`
                            : 'Belum ada'}
                        </strong>
                      </li>
                      <li>
                        • Misi Selesai:{' '}
                        <strong className="text-[var(--text-primary)]">
                          {localSummary.completedQuestsCount}/
                          {localSummary.questsCount}
                        </strong>
                      </li>
                      <li>
                        • Diperbarui:{' '}
                        <strong className="text-[var(--text-primary)]">
                          {formatSyncTimestamp(localSummary.updatedAt)}
                        </strong>
                      </li>
                    </ul>
                  </div>

                  {/* Incoming Imported Summary */}
                  <div className="rounded-xl border border-amber-500/50 bg-amber-500/15 p-3 text-xs">
                    <p className="font-bold text-amber-300">
                      📥 Data Baru yang Akan Dimuat
                    </p>
                    <ul className="mt-1.5 space-y-1 text-[var(--text-primary)]">
                      <li>
                        • Status:{' '}
                        <strong>Level {pendingOverwrite.summary.level}</strong>{' '}
                        ({pendingOverwrite.summary.totalXp} XP)
                      </li>
                      <li>
                        • Api Streak:{' '}
                        <strong>
                          {pendingOverwrite.summary.dailyStrike} Hari
                        </strong>
                      </li>
                      <li>
                        • Kronik Peta:{' '}
                        <strong>
                          {pendingOverwrite.summary.currentDay
                            ? `Hari ke-${pendingOverwrite.summary.currentDay}/${pendingOverwrite.summary.durationDays}`
                            : 'Belum ada'}
                        </strong>
                      </li>
                      <li>
                        • Misi Selesai:{' '}
                        <strong>
                          {pendingOverwrite.summary.completedQuestsCount}/
                          {pendingOverwrite.summary.questsCount}
                        </strong>
                      </li>
                      <li>
                        • Diperbarui:{' '}
                        <strong>
                          {formatSyncTimestamp(
                            pendingOverwrite.summary.updatedAt
                          )}
                        </strong>
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingOverwrite(null)}
                    className="rounded-xl border border-[var(--border-ornate)] px-3.5 py-2 text-xs font-bold text-[var(--text-secondary)]"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmOverwrite}
                    className="rpg-btn-gold rounded-xl px-4 py-2 text-xs font-bold"
                  >
                    ✓ Konfirmasi &amp; Timpa Data Lokal
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            TAB 1: EXPORT & IMPORT JSON LOKAL
            ==================================================================== */}
        {modeTab === 'local' && (
          <div className="mt-4 space-y-4">
            {/* Export Box */}
            <div className="rpg-surface-inset rounded-xl p-4">
              <h3 className="font-rpg-serif text-xs font-bold uppercase tracking-wider text-amber-400">
                1. Export Progress (.json) dari Perangkat Ini
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Unduh seluruh state aplikasi (XP, Level, Daily Strike, currentDay, Roadmap, Kebiasaan &amp; checklist sub-langkah) ke file <code>.json</code> atau salin ke clipboard.
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleExportFile}
                  className="rpg-btn-gold inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
                >
                  <Download className="h-4 w-4" />
                  Export Progress (.json)
                </button>

                <button
                  type="button"
                  onClick={handleCopyJsonClipboard}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] px-3.5 py-2.5 text-xs font-bold text-[var(--text-primary)] transition hover:border-amber-500/50"
                >
                  <Copy className="h-3.5 w-3.5 text-amber-400" />
                  Salin JSON ke Clipboard
                </button>
              </div>
            </div>

            {/* Import Box */}
            <div className="rpg-surface-inset rounded-xl p-4">
              <h3 className="font-rpg-serif text-xs font-bold uppercase tracking-wider text-amber-400">
                2. Import Progress (.json) ke Perangkat Ini
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Pilih file <code>.json</code> hasil export dari perangkat lain atau tempel teks JSON di bawah. Sistem akan memvalidasi format dan meminta konfirmasi sebelum menimpa data.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <label className="rpg-btn-gold inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold">
                  <Upload className="h-4 w-4" />
                  <span>Import Progress (.json)</span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileInputChange}
                    className="sr-only"
                  />
                </label>
                <span className="text-xs text-[var(--text-muted)]">
                  atau tempel teks JSON secara manual:
                </span>
              </div>

              <textarea
                rows={3}
                value={rawJsonInput}
                onChange={(e) => setRawJsonInput(e.target.value)}
                placeholder='Tempel isi JSON progress di sini (misal: {"app":"game-of-life", ...})'
                className="mt-2.5 w-full rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-card)] p-3 text-xs text-[var(--text-primary)] outline-none focus:border-amber-500"
              />

              <div className="mt-2.5 flex justify-end">
                <button
                  type="button"
                  disabled={!rawJsonInput.trim()}
                  onClick={() =>
                    stageJsonForConfirmation(
                      rawJsonInput.trim(),
                      'Teks JSON Manual'
                    )
                  }
                  className="rounded-xl border border-emerald-500/50 bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/30 disabled:opacity-40"
                >
                  Validasi &amp; Pratinjau Import JSON
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            TAB 2: OPSI CLOUD SYNC RINGAN (Supabase / Firebase)
            ==================================================================== */}
        {modeTab === 'cloud' && (
          <div className="mt-4 space-y-4">
            <div className="rpg-surface-inset rounded-xl p-3.5 text-xs">
              <p className="flex items-center gap-1.5 font-bold text-amber-400">
                <ShieldCheck className="h-4 w-4" />
                Sinkronisasi Terkontrol, Hemat Kuota &amp; Anti-Timpa Sembarangan
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                Tidak ada polling otomatis di background. Sinkronisasi hanya berjalan saat kamu menekan tombol <strong>Sync Progress</strong> (atau opsional 1x saat aplikasi dibuka) dengan membandingkan timestamp <code>updatedAt</code> antara perangkat lokal dan Cloud.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-[var(--text-secondary)]">
                  ID Profil / Pengguna (Sama di Semua Perangkat) *
                </label>
                <input
                  type="text"
                  value={cloudConfig.profileId}
                  onChange={(e) =>
                    handleUpdateCloudField('profileId', e.target.value)
                  }
                  placeholder="Contoh: alvin-poco-pad8"
                  className="mt-1 w-full rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-inset)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--text-secondary)]">
                  Provider Cloud Ringan
                </label>
                <select
                  value={cloudConfig.provider}
                  onChange={(e) =>
                    handleUpdateCloudField('provider', e.target.value)
                  }
                  className="mt-1 w-full rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-inset)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-amber-500"
                >
                  <option value="supabase">
                    Supabase REST API (Table game_of_life_sync)
                  </option>
                  <option value="firebase">
                    Firebase Realtime Database (REST URL)
                  </option>
                </select>
              </div>
            </div>

            {cloudConfig.provider === 'firebase' ? (
              <div>
                <label className="block text-xs font-bold text-[var(--text-secondary)]">
                  Firebase Realtime Database URL (dari .env{' '}
                  <code>VITE_FIREBASE_DB_URL</code> atau input lokal)
                </label>
                <input
                  type="url"
                  value={cloudConfig.firebaseDbUrl}
                  onChange={(e) =>
                    handleUpdateCloudField('firebaseDbUrl', e.target.value)
                  }
                  placeholder="https://nama-project-default-rtdb.asia-southeast1.firebasedatabase.app"
                  className="mt-1 w-full rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-inset)] px-3.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-amber-500"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[var(--text-secondary)]">
                    Supabase Project URL (<code>VITE_SUPABASE_URL</code>)
                  </label>
                  <input
                    type="url"
                    value={cloudConfig.supabaseUrl}
                    onChange={(e) =>
                      handleUpdateCloudField('supabaseUrl', e.target.value)
                    }
                    placeholder="https://flnbvctmkwracuulxgqo.supabase.co"
                    className="mt-1 w-full rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-inset)] px-3.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--text-secondary)]">
                    Supabase Anon Public Key (
                    <code>VITE_SUPABASE_ANON_KEY</code>)
                  </label>
                  <input
                    type="password"
                    value={cloudConfig.supabaseAnonKey}
                    onChange={(e) =>
                      handleUpdateCloudField('supabaseAnonKey', e.target.value)
                    }
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI..."
                    className="mt-1 w-full rounded-xl border border-[var(--border-ornate)] bg-[var(--bg-inset)] px-3.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            )}

            {/* Option: Sync 1x on initial app load */}
            <label className="rpg-surface-inset flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs select-none">
              <input
                type="checkbox"
                checked={Boolean(cloudConfig.syncOnLoad)}
                onChange={(e) =>
                  handleUpdateCloudField('syncOnLoad', e.target.checked)
                }
                className="h-4 w-4 cursor-pointer accent-amber-500"
              />
              <span className="font-medium text-[var(--text-secondary)]">
                Jalankan pengecekan sinkronisasi 1x saat aplikasi pertama kali dibuka/dimuat ulang (tetap utamakan cache <code>localStorage</code>)
              </span>
            </label>

            {/* Cloud Sync Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-ornate)] pt-3">
              <div className="text-[11px] text-[var(--text-muted)]">
                Terakhir Sync Cloud:{' '}
                <strong className="text-[var(--text-primary)]">
                  {cloudConfig.lastSyncedAt
                    ? formatSyncTimestamp(cloudConfig.lastSyncedAt)
                    : 'Belum pernah'}
                </strong>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => handleSmartCloudSync('pull')}
                  className="rpg-surface-inset inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-amber-500/50 disabled:opacity-50"
                  title="Ambil data dari Cloud dengan konfirmasi"
                >
                  <ArrowDownCircle className="h-3.5 w-3.5 text-emerald-400" />
                  Pull Cloud
                </button>

                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => handleSmartCloudSync('push')}
                  className="rpg-surface-inset inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-amber-500/50 disabled:opacity-50"
                  title="Upload paksa data perangkat ini ke Cloud"
                >
                  <ArrowUpCircle className="h-3.5 w-3.5 text-amber-400" />
                  Push Cloud
                </button>

                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => handleSmartCloudSync('auto')}
                  className="rpg-btn-gold inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`}
                  />
                  {isSyncing ? 'Menyinkronkan...' : 'Sync Progress'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
