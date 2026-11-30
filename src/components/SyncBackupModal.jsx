import React, { useState } from 'react';
import {
  Smartphone,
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
        message: 'File backup JSON telah diunduh. Kamu bisa mengimpornya di perangkat lain.',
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
          message: 'Kirim teks JSON ini ke HP/Tablet/Laptop lain untuk di-import.',
        });
      }
    } catch (err) {
      setValidationError('Gagal menyalin otomatis. Gunakan tombol Export Progress (.json).');
    }
  };

  // 2. Validate & Stage Import Progress (.json) for Confirmation
  const stageJsonForConfirmation = (rawInput, sourceLabel = 'File JSON Lokal') => {
    setValidationError('');
    const result = validateAndParseProgressJson(rawInput);
    if (!result.valid || !result.normalizedState) {
      setValidationError(result.error || 'Format JSON tidak valid.');
      setPendingOverwrite(null);
      return;
    }

    const timeComparison = compareSyncTimestamps(gameState, result.normalizedState);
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
    } catch (err) {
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
        'Mohon isi ID Profil/Pengguna serta URL Endpoint Cloud (Firebase atau Supabase) terlebih dahulu.'
      );
      return;
    }

    setIsSyncing(true);
    try {
      // If user explicitly clicked "Pull dari Cloud", fetch and stage for safe confirmation first
      if (direction === 'pull') {
        const remoteBundle = await fetchCloudSnapshot(cloudConfig);
        if (!remoteBundle) {
          throw new Error(
            `Belum ada data di Cloud untuk ID Profil "${cloudConfig.profileId}".`
          );
        }
        stageJsonForConfirmation(
          remoteBundle,
          `Cloud (${cloudConfig.provider.toUpperCase()} • ID: ${cloudConfig.profileId})`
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
              ? 'Sync Progress ke Cloud Berhasil!'
              : 'Progress Sudah Sinkron',
          message: result.message,
        });
      }
    } catch (err) {
      setValidationError(err.message || 'Gagal melakukan sinkronisasi dengan Cloud.');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cross-Device Sync and Backup"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3.5 backdrop-blur-xs sm:p-4"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                Cross-Device Sync &amp; Backup Progress
              </h2>
              <p className="text-xs text-slate-500">
                Sinkronkan XP, Level, Daily Strike, Kebiasaan &amp; Roadmap di Laptop, Xiaomi Pad 8, dan Poco X6 Pro
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Local Cache Timestamp Status Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <Clock className="h-3.5 w-3.5 text-indigo-600" />
            <span>Pembaruan Lokal Terakhir (updatedAt):</span>
            <strong className="font-bold text-slate-900">
              {formatSyncTimestamp(localSummary.updatedAt)}
            </strong>
          </div>
          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
            Lv.{localSummary.level} • {localSummary.totalXp} XP • 🔥 {localSummary.dailyStrike}
          </span>
        </div>

        {/* Mode Switcher Tabs: 1. Export & Import JSON Lokal | 2. Cloud Sync Ringan */}
        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setModeTab('local');
              setValidationError('');
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              modeTab === 'local'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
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
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Cloud className="h-3.5 w-3.5" />
            <span>2. Cloud Sync Ringan (Opsional)</span>
          </button>
        </div>

        {/* Error Banner */}
        {validationError && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div className="flex-1 font-medium">{validationError}</div>
          </div>
        )}

        {/* Cloud Success Banner */}
        {cloudStatusMsg && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div className="flex-1 font-medium">{cloudStatusMsg.text}</div>
          </div>
        )}

        {/* ====================================================================
            SAFE OVERWRITE CONFIRMATION DIALOG (Shown before overwriting localStorage)
            ==================================================================== */}
        {pendingOverwrite && (
          <div className="mt-4 rounded-2xl border-2 border-amber-300 bg-amber-50/90 p-4 text-amber-950 shadow-sm">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div className="flex-1">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-900 sm:text-sm">
                  Konfirmasi Sebelum Menimpa Data Lokal
                </h3>
                <p className="mt-1 text-xs text-amber-800">
                  Format data dari <strong>{pendingOverwrite.sourceLabel}</strong> valid. Bandingkan ringkasan di bawah sebelum menimpa data di perangkat ini:
                </p>

                {pendingOverwrite.timeComparison.decision === 'local_newer' && (
                  <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-800">
                    ⚠️ Perhatian: Timestamp data lokal di perangkat ini LEBIH BARU daripada data yang akan di-import!
                  </p>
                )}

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Current Local Summary */}
                  <div className="rounded-xl border border-amber-200 bg-white/90 p-3 text-xs">
                    <p className="font-bold text-slate-600">
                      💻 Data Lokal Saat Ini (Akan Ditimpa)
                    </p>
                    <ul className="mt-1.5 space-y-1 text-slate-700">
                      <li>
                        • Status: <strong>Level {localSummary.level}</strong> ({localSummary.totalXp} XP)
                      </li>
                      <li>
                        • Daily Strike: <strong>{localSummary.dailyStrike} Hari</strong>
                      </li>
                      <li>
                        • Roadmap:{' '}
                        <strong>
                          {localSummary.currentDay
                            ? `Hari ke-${localSummary.currentDay}/${localSummary.durationDays}`
                            : 'Belum ada'}
                        </strong>
                      </li>
                      <li>
                        • Misi Selesai:{' '}
                        <strong>
                          {localSummary.completedQuestsCount}/{localSummary.questsCount}
                        </strong>
                      </li>
                      <li>
                        • Diperbarui:{' '}
                        <strong>{formatSyncTimestamp(localSummary.updatedAt)}</strong>
                      </li>
                    </ul>
                  </div>

                  {/* Incoming Imported Summary */}
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs">
                    <p className="font-bold text-indigo-900">
                      📥 Data Baru yang Akan Dimuat
                    </p>
                    <ul className="mt-1.5 space-y-1 text-indigo-950">
                      <li>
                        • Status: <strong>Level {pendingOverwrite.summary.level}</strong> (
                        {pendingOverwrite.summary.totalXp} XP)
                      </li>
                      <li>
                        • Daily Strike: <strong>{pendingOverwrite.summary.dailyStrike} Hari</strong>
                      </li>
                      <li>
                        • Roadmap:{' '}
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
                        <strong>{formatSyncTimestamp(pendingOverwrite.summary.updatedAt)}</strong>
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingOverwrite(null)}
                    className="rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmOverwrite}
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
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
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                1. Export Progress (.json) dari Perangkat Ini
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Unduh seluruh state aplikasi (XP, Level, Daily Strike, currentDay, Roadmap, Kebiasaan &amp; checklist sub-langkah) ke file <code>.json</code> atau salin ke clipboard.
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleExportFile}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  <Download className="h-4 w-4" />
                  Export Progress (.json)
                </button>

                <button
                  type="button"
                  onClick={handleCopyJsonClipboard}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Salin JSON ke Clipboard
                </button>
              </div>
            </div>

            {/* Import Box */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                2. Import Progress (.json) ke Perangkat Ini
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Pilih file <code>.json</code> hasil export dari perangkat lain atau tempel teks JSON di bawah. Sistem akan memvalidasi format dan meminta konfirmasi sebelum menimpa data.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-600">
                  <Upload className="h-4 w-4" />
                  <span>Import Progress (.json)</span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileInputChange}
                    className="sr-only"
                  />
                </label>
                <span className="text-xs text-slate-400">
                  atau tempel teks JSON secara manual:
                </span>
              </div>

              <textarea
                rows={3}
                value={rawJsonInput}
                onChange={(e) => setRawJsonInput(e.target.value)}
                placeholder='Tempel isi JSON progress di sini (misal: {"app":"game-of-life", ...})'
                className="mt-2.5 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
              />

              <div className="mt-2.5 flex justify-end">
                <button
                  type="button"
                  disabled={!rawJsonInput.trim()}
                  onClick={() =>
                    stageJsonForConfirmation(rawJsonInput.trim(), 'Teks JSON Manual')
                  }
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  Validasi &amp; Pratinjau Import JSON
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            TAB 2: OPSI CLOUD SYNC RINGAN (Firebase Realtime DB / Supabase REST)
            ==================================================================== */}
        {modeTab === 'cloud' && (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5 text-xs text-indigo-950">
              <p className="flex items-center gap-1.5 font-bold text-indigo-900">
                <ShieldCheck className="h-4 w-4 text-indigo-600" />
                Sinkronisasi Terkontrol, Hemat Kuota &amp; Anti-Timpa Sembarangan
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-indigo-800">
                Tidak ada polling otomatis di background. Sinkronisasi hanya berjalan saat kamu menekan tombol <strong>Sync Progress</strong> (atau opsional 1x saat aplikasi dibuka) dengan membandingkan timestamp <code>updatedAt</code> antara perangkat lokal dan Cloud.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  ID Profil / Pengguna (Sama di Semua Perangkat) *
                </label>
                <input
                  type="text"
                  value={cloudConfig.profileId}
                  onChange={(e) => handleUpdateCloudField('profileId', e.target.value)}
                  placeholder="Contoh: alvin-poco-pad"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Provider Cloud Ringan
                </label>
                <select
                  value={cloudConfig.provider}
                  onChange={(e) => handleUpdateCloudField('provider', e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500"
                >
                  <option value="firebase">Firebase Realtime Database (REST URL)</option>
                  <option value="supabase">Supabase REST API (Table Upsert)</option>
                </select>
              </div>
            </div>

            {cloudConfig.provider === 'firebase' ? (
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Firebase Realtime Database URL (dari .env <code>VITE_FIREBASE_DB_URL</code> atau input lokal)
                </label>
                <input
                  type="url"
                  value={cloudConfig.firebaseDbUrl}
                  onChange={(e) =>
                    handleUpdateCloudField('firebaseDbUrl', e.target.value)
                  }
                  placeholder="https://nama-project-default-rtdb.asia-southeast1.firebasedatabase.app"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Supabase Project URL (<code>VITE_SUPABASE_URL</code>)
                  </label>
                  <input
                    type="url"
                    value={cloudConfig.supabaseUrl}
                    onChange={(e) =>
                      handleUpdateCloudField('supabaseUrl', e.target.value)
                    }
                    placeholder="https://xyzcompany.supabase.co"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Supabase Anon Public Key (<code>VITE_SUPABASE_ANON_KEY</code>)
                  </label>
                  <input
                    type="password"
                    value={cloudConfig.supabaseAnonKey}
                    onChange={(e) =>
                      handleUpdateCloudField('supabaseAnonKey', e.target.value)
                    }
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI..."
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            )}

            {/* Option: Sync 1x on initial app load */}
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs select-none">
              <input
                type="checkbox"
                checked={Boolean(cloudConfig.syncOnLoad)}
                onChange={(e) =>
                  handleUpdateCloudField('syncOnLoad', e.target.checked)
                }
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              <span className="font-medium text-slate-700">
                Jalankan pengecekan sinkronisasi 1x saat aplikasi pertama kali dibuka/dimuat ulang (tetap utamakan cache <code>localStorage</code>)
              </span>
            </label>

            {/* Cloud Sync Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-3">
              <div className="text-[11px] text-slate-500">
                Terakhir Sync Cloud:{' '}
                <strong className="text-slate-700">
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  title="Ambil data dari Cloud dengan konfirmasi"
                >
                  <ArrowDownCircle className="h-3.5 w-3.5 text-sky-600" />
                  Pull Cloud
                </button>

                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => handleSmartCloudSync('push')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  title="Upload paksa data perangkat ini ke Cloud"
                >
                  <ArrowUpCircle className="h-3.5 w-3.5 text-indigo-600" />
                  Push Cloud
                </button>

                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => handleSmartCloudSync('auto')}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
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
