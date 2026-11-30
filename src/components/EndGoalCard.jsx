import React, { useState, useEffect } from 'react';
import { Target, Edit3, Check, X, Sparkles, Compass } from 'lucide-react';

export default function EndGoalCard({ endGoal, onUpdateEndGoal }) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(endGoal?.title || '');
  const [category, setCategory] = useState(endGoal?.category || 'Tujuan Utama');
  const [targetNote, setTargetNote] = useState(endGoal?.targetNote || '');
  const [error, setError] = useState('');

  useEffect(() => {
    setTitle(endGoal?.title || '');
    setCategory(endGoal?.category || 'Tujuan Utama');
    setTargetNote(endGoal?.targetNote || '');
  }, [endGoal]);

  const handleSave = (e) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Tujuan Akhir tidak boleh kosong.');
      return;
    }
    onUpdateEndGoal({
      title: trimmedTitle,
      category: category.trim() || 'Tujuan Utama',
      targetNote: targetNote.trim() || 'Fokus konsisten setiap hari untuk mencapai Tujuan Akhir.',
    });
    setError('');
    setIsEditing(false);
  };

  const handleCancel = () => {
    setTitle(endGoal?.title || '');
    setCategory(endGoal?.category || 'Tujuan Utama');
    setTargetNote(endGoal?.targetNote || '');
    setError('');
    setIsEditing(false);
  };

  return (
    <section
      aria-label="End Goal Section"
      className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-200 hover:shadow-md sm:p-7"
    >
      {/* Subtle decorative gradient bar on top */}
      <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-indigo-600 via-violet-500 to-sky-500" />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
            <Target className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                End Goal Aktif
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                <Compass className="h-3 w-3 text-slate-500" />
                {endGoal?.category || 'Tujuan Utama'}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Satu bintang utara utama yang mengarahkan seluruh misi harianmu
            </p>
          </div>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Ubah Tujuan
          </button>
        )}
      </div>

      {!isEditing ? (
        <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5">
          <h2 className="text-lg font-bold leading-snug text-slate-900 sm:text-xl">
            {endGoal?.title}
          </h2>
          {endGoal?.targetNote && (
            <p className="mt-2 flex items-start gap-2 text-sm text-slate-600">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <span>{endGoal.targetNote}</span>
            </p>
          )}
        </div>
      ) : (
        <form onSubmit={handleSave} className="mt-5 space-y-4 rounded-xl border border-indigo-100 bg-indigo-50/30 p-4 sm:p-5">
          <div>
            <label htmlFor="end-goal-title" className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
              Tujuan Akhir Utama <span className="text-rose-500">*</span>
            </label>
            <input
              id="end-goal-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="Contoh: Membangun Portofolio & Diterima sebagai Senior Frontend Engineer"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              autoFocus
            />
            {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="end-goal-category" className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Kategori / Fokus
              </label>
              <input
                id="end-goal-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Contoh: Karier & Mastery"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="end-goal-note" className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Catatan Motivasi / Strategi
              </label>
              <input
                id="end-goal-note"
                type="text"
                value={targetNote}
                onChange={(e) => setTargetNote(e.target.value)}
                placeholder="Contoh: Selesaikan minimal 1 misi prioritas setiap hari tanpa putus."
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" />
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <Check className="h-3.5 w-3.5" />
              Simpan Tujuan
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
