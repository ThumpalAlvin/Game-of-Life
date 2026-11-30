import React, { useState } from 'react';
import {
  Wrench,
  PlusCircle,
  FastForward,
  RotateCcw,
  Calendar,
  Info,
  SkipForward,
} from 'lucide-react';
import { formatDisplayDate } from '../utils/gamification';

export default function DevTestingControls({
  currentDate,
  onAddQuest,
  onSimulateNextDay,
  onResetAllData,
}) {
  const [title, setTitle] = useState('');
  const [xp, setXp] = useState(35);
  const [category, setCategory] = useState('Custom');
  const [formError, setFormError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const numericXp = Number(xp);

    if (!cleanTitle) {
      setFormError('Nama misi wajib diisi.');
      return;
    }
    if (!numericXp || numericXp <= 0 || numericXp > 1000) {
      setFormError('Bobot XP harus berupa angka antara 1 hingga 1000.');
      return;
    }

    onAddQuest({
      title: cleanTitle,
      xp: numericXp,
      category,
    });

    setTitle('');
    setFormError('');
  };

  return (
    <aside
      aria-label="Dev and Testing Controls"
      className="rounded-2xl border border-dashed border-slate-300 bg-slate-100/75 p-6 shadow-sm"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-white">
            <Wrench className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                Dev / Testing Controls
              </h2>
              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                MVP Stage 1 Sandbox
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Panel simulasi untuk menguji penambahan misi manual, kenaikan Level, dan logika Daily Strike
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm">
          <Calendar className="h-3.5 w-3.5 text-indigo-600" />
          <span>Tanggal Simulasi Aktif:</span>
          <strong className="text-indigo-700" data-testid="active-simulated-date">
            {formatDisplayDate(currentDate)}
          </strong>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column: Form Tambah Misi Manual Sementara (7 cols) */}
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5 lg:col-span-7"
        >
          <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
            <PlusCircle className="h-4 w-4 text-indigo-600" />
            Tambah Misi Manual Sementara
          </h3>

          <div className="mt-3.5 space-y-3.5">
            <div>
              <label htmlFor="dev-quest-title" className="block text-xs font-semibold text-slate-700">
                Nama Misi Harian
              </label>
              <input
                id="dev-quest-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="Contoh: Selesaikan 2 Modul React & Tailwind"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="dev-quest-xp" className="block text-xs font-semibold text-slate-700">
                  Bobot XP
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    id="dev-quest-xp"
                    type="number"
                    min={1}
                    max={1000}
                    value={xp}
                    onChange={(e) => setXp(e.target.value)}
                    className="w-24 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <div className="flex flex-wrap gap-1">
                    {[25, 50, 100].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setXp(preset)}
                        className={`rounded-lg px-2 py-1 text-xs font-semibold transition ${
                          Number(xp) === preset
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        +{preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="dev-quest-category" className="block text-xs font-semibold text-slate-700">
                  Kategori Atribut
                </label>
                <select
                  id="dev-quest-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="Custom">Custom</option>
                  <option value="Intelligence">Intelligence</option>
                  <option value="Vitality">Vitality</option>
                  <option value="Wisdom">Wisdom</option>
                  <option value="Discipline">Discipline</option>
                </select>
              </div>
            </div>

            {formError && <p className="text-xs font-semibold text-rose-600">{formError}</p>}

            <div className="pt-1">
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-600 sm:w-auto"
              >
                <PlusCircle className="h-4 w-4" />
                Tambah Misi ke Daftar
              </button>
            </div>
          </div>
        </form>

        {/* Right column: Simulasi Hari Berikutnya & Reset (5 cols) */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5 lg:col-span-5">
          <div>
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              <FastForward className="h-4 w-4 text-indigo-600" />
              Simulasi Waktu & Pengujian Streak
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Majukan tanggal untuk mereset status centang misi harian dan menguji apakah{' '}
              <strong>Daily Strike</strong> bertambah atau ter-reset ke <strong>0</strong>.
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => onSimulateNextDay(1)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.99]"
              >
                <FastForward className="h-4 w-4" />
                Simulasi Hari Berikutnya (+1 Hari)
              </button>

              <button
                type="button"
                onClick={() => onSimulateNextDay(2)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
              >
                <SkipForward className="h-4 w-4 text-amber-700" />
                Simulasi Terlewat &gt;1 Hari (+2 Hari Tanpa Aktivitas)
              </button>
            </div>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3">
            <div className="mb-3 flex items-start gap-2 rounded-lg bg-slate-50 p-2.5 text-[11px] leading-normal text-slate-600">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>
                <strong>Tips Uji:</strong> Centang 1 misi (+1 Strike), lalu klik{' '}
                <em>Simulasi Hari Berikutnya</em> dan centang lagi untuk melihat streak naik. Klik{' '}
                <em>Simulasi Hari Berikutnya</em> 2x tanpa menyelesaikan misi untuk melihat streak kembali ke 0.
              </span>
            </div>

            <button
              type="button"
              onClick={onResetAllData}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Semua Data localStorage ke Default
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
