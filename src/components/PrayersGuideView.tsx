import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  Search,
  Minus,
  Plus,
  Clock,
  CheckCircle2,
  BookOpenCheck,
  Info,
} from 'lucide-react';
import { PRAYERS_GUIDE, PrayerCategory, PrayerGuideItem } from '../data/prayersGuideData';
import { POSE_IMAGES, POSE_LABELS, PoseKey } from '../types';
import { playSoftTap } from '../utils/uiSounds';
import { matchesArabicQuery } from '../utils/arabicSearch';

interface PrayersGuideViewProps {
  readerFontSize: number;
  onChangeFontSize: (size: number) => void;
}

type FilterMode = 'all' | PrayerCategory;

export const PrayersGuideView: React.FC<PrayersGuideViewProps> = ({
  readerFontSize,
  onChangeFontSize,
}) => {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [query, setQuery] = useState('');
  const [activePrayer, setActivePrayer] = useState<PrayerGuideItem | null>(null);
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Partial<Record<PoseKey, boolean>>>({});

  // All hooks MUST stay unconditionally above any early return
  const filteredPrayers = useMemo(() => {
    const q = query.trim();
    return PRAYERS_GUIDE.filter((item) => {
      if (filter !== 'all' && item.category !== filter) return false;
      if (!q) return true;
      return (
        matchesArabicQuery(item.title, q) ||
        matchesArabicQuery(item.shortTitle, q) ||
        matchesArabicQuery(item.summary, q) ||
        matchesArabicQuery(item.timing, q)
      );
    });
  }, [filter, query]);

  const obligatoryCount = useMemo(
    () => PRAYERS_GUIDE.filter((p) => p.category === 'obligatory').length,
    []
  );
  const recommendedCount = useMemo(
    () => PRAYERS_GUIDE.filter((p) => p.category === 'recommended').length,
    []
  );

  const openPrayer = (item: PrayerGuideItem) => {
    playSoftTap();
    setActivePrayer(item);
    setActiveStepIdx(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closePrayer = () => {
    playSoftTap();
    setActivePrayer(null);
    setActiveStepIdx(null);
  };

  const handleImgError = (pose: PoseKey) => {
    setFailedImages((prev) => ({ ...prev, [pose]: true }));
  };

  const tabs: Array<{ id: FilterMode; label: string; count: number }> = [
    { id: 'all', label: 'الكل', count: PRAYERS_GUIDE.length },
    { id: 'obligatory', label: 'الواجبة', count: obligatoryCount },
    { id: 'recommended', label: 'غير الواجبة', count: recommendedCount },
  ];

  // Detailed Illustrated Step-by-Step View for Selected Prayer
  if (activePrayer) {
    const focusedStep =
      activeStepIdx !== null && activePrayer.steps[activeStepIdx]
        ? activePrayer.steps[activeStepIdx]
        : null;

    return (
      <div className="space-y-5 animate-soft-in max-w-3xl mx-auto">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={closePrayer}
            className="min-h-[44px] px-3.5 rounded-xl border theme-divider theme-card flex items-center gap-2 text-sm font-semibold theme-text cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
            <span>العودة إلى الصلوات</span>
          </button>

          <div className="flex items-center gap-1.5 rounded-xl border theme-divider theme-card p-1">
            <button
              onClick={() => {
                playSoftTap();
                onChangeFontSize(Math.max(18, readerFontSize - 2));
              }}
              className="w-9 h-9 rounded-lg theme-subtle flex items-center justify-center theme-text cursor-pointer"
              aria-label="تصغير الخط"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold tabular-nums theme-text-muted w-8 text-center">
              {readerFontSize}
            </span>
            <button
              onClick={() => {
                playSoftTap();
                onChangeFontSize(Math.min(34, readerFontSize + 2));
              }}
              className="w-9 h-9 rounded-lg theme-subtle flex items-center justify-center theme-text cursor-pointer"
              aria-label="تكبير الخط"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Header Summary Card */}
        <section className="rounded-3xl border theme-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b theme-divider pb-4">
            <div>
              <p className="text-xs font-bold theme-gold mb-1">
                {activePrayer.category === 'obligatory' ? 'صلاة واجبة' : 'صلاة مستحبة (غير واجبة)'}
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold theme-text leading-snug">
                {activePrayer.title}
              </h1>
            </div>
            <span className="text-sm font-bold theme-text tabular-nums shrink-0 pt-1">
              {activePrayer.rakats}
            </span>
          </div>

          <p className="text-sm theme-text-secondary leading-relaxed">{activePrayer.summary}</p>

          <div className="flex items-start gap-2.5 text-xs sm:text-sm theme-text-secondary">
            <Clock className="w-4 h-4 theme-gold shrink-0 mt-0.5" />
            <span>
              <strong className="theme-text">الوقت: </strong>
              {activePrayer.timing}
            </span>
          </div>

          {/* Niyyah */}
          <div className="rounded-2xl border border-amber-500/35 theme-gold-bg p-4 space-y-1">
            <p className="text-xs font-bold theme-gold">صيغة النية (تُستحضر في القلب)</p>
            <p
              className="font-quran theme-text leading-relaxed"
              style={{ fontSize: `${Math.max(19, readerFontSize - 2)}px` }}
            >
              «{activePrayer.niyyah}»
            </p>
          </div>

          {/* Requirements Checklist */}
          <div className="space-y-2 pt-1">
            <h2 className="text-sm font-bold theme-text">المطلوب منك قبل وأثناء الصلاة</h2>
            <ul className="space-y-2">
              {activePrayer.requirements.map((req, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-xs sm:text-sm theme-text-secondary leading-relaxed"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>

          {activePrayer.notes && (
            <div className="rounded-2xl theme-subtle border theme-divider p-3.5 flex items-start gap-2.5 text-xs sm:text-sm theme-text-secondary leading-relaxed">
              <Info className="w-4 h-4 theme-gold shrink-0 mt-0.5" />
              <span>{activePrayer.notes}</span>
            </div>
          )}
        </section>

        {/* View Mode Switcher: All Steps vs Focused Step-by-Step */}
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold theme-text">كيفية الصلاة بالصور والكتابة</h2>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                playSoftTap();
                setActiveStepIdx(null);
              }}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold transition cursor-pointer ${
                activeStepIdx === null
                  ? 'bg-amber-600 text-white'
                  : 'border theme-divider theme-card theme-text-secondary'
              }`}
            >
              عرض الكل
            </button>
            <button
              onClick={() => {
                playSoftTap();
                setActiveStepIdx(0);
              }}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold transition cursor-pointer ${
                activeStepIdx !== null
                  ? 'bg-amber-600 text-white'
                  : 'border theme-divider theme-card theme-text-secondary'
              }`}
            >
              خطوة بخطوة
            </button>
          </div>
        </div>

        {/* Focused Step-by-Step Mode */}
        {focusedStep && activeStepIdx !== null ? (
          <section className="rounded-3xl border theme-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between text-xs theme-text-muted">
              <span className="font-bold theme-gold">
                الخطوة {activeStepIdx + 1} من {activePrayer.steps.length}
              </span>
              <span>{POSE_LABELS[focusedStep.pose]}</span>
            </div>

            <div className="h-1.5 rounded-full theme-subtle overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-600 transition-all duration-300"
                style={{ width: `${((activeStepIdx + 1) / activePrayer.steps.length) * 100}%` }}
              />
            </div>

            <div className="bg-white rounded-2xl border theme-divider p-3 flex items-center justify-center h-56 sm:h-64 overflow-hidden">
              {!failedImages[focusedStep.pose] ? (
                <img
                  src={POSE_IMAGES[focusedStep.pose]}
                  alt={POSE_LABELS[focusedStep.pose]}
                  referrerPolicy="no-referrer"
                  onError={() => handleImgError(focusedStep.pose)}
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <span className="text-sm font-semibold text-black">
                  {POSE_LABELS[focusedStep.pose]}
                </span>
              )}
            </div>

            <div className="space-y-3">
              <h3 className="text-lg sm:text-xl font-bold theme-text">{focusedStep.title}</h3>
              <p className="text-sm sm:text-base theme-text-secondary leading-relaxed">
                {focusedStep.text}
              </p>
              {focusedStep.dhikr && (
                <div className="rounded-2xl theme-subtle border theme-divider p-4">
                  <p className="text-[11px] font-bold theme-gold mb-1">الذكر / القراءة</p>
                  <p
                    className="font-quran theme-text leading-[2]"
                    style={{ fontSize: `${Math.max(18, readerFontSize - 2)}px` }}
                  >
                    {focusedStep.dhikr}
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t theme-divider">
              <button
                onClick={() => {
                  playSoftTap();
                  setActiveStepIdx(Math.max(0, activeStepIdx - 1));
                }}
                disabled={activeStepIdx === 0}
                className="min-h-[44px] px-4 rounded-xl border theme-divider theme-subtle theme-text text-sm font-semibold flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
                <span>السابق</span>
              </button>

              <button
                onClick={() => {
                  playSoftTap();
                  if (activeStepIdx < activePrayer.steps.length - 1) {
                    setActiveStepIdx(activeStepIdx + 1);
                  } else {
                    setActiveStepIdx(null);
                  }
                }}
                className="min-h-[44px] px-5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <span>
                  {activeStepIdx < activePrayer.steps.length - 1 ? 'التالي' : 'إتمام الشرح'}
                </span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </section>
        ) : (
          /* All Steps Illustrated List */
          <div className="space-y-4">
            {activePrayer.steps.map((step, idx) => (
              <article
                key={idx}
                className="rounded-3xl border theme-card p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:gap-5 items-stretch"
              >
                <div className="bg-white rounded-2xl border theme-divider p-2.5 flex flex-col items-center justify-center sm:w-40 md:w-44 h-44 sm:h-auto shrink-0 overflow-hidden">
                  {!failedImages[step.pose] ? (
                    <img
                      src={POSE_IMAGES[step.pose]}
                      alt={POSE_LABELS[step.pose]}
                      referrerPolicy="no-referrer"
                      onError={() => handleImgError(step.pose)}
                      className="max-h-36 sm:max-h-32 max-w-full object-contain"
                    />
                  ) : (
                    <BookOpenCheck className="w-8 h-8 text-amber-600" />
                  )}
                  <span className="text-[10px] font-semibold text-black mt-1.5 text-center">
                    {POSE_LABELS[step.pose]}
                  </span>
                </div>

                <div className="flex-1 min-w-0 space-y-2.5">
                  <h3 className="text-base sm:text-lg font-bold theme-text leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-sm theme-text-secondary leading-relaxed">{step.text}</p>
                  {step.dhikr && (
                    <div className="rounded-2xl theme-subtle border theme-divider px-4 py-3">
                      <p
                        className="font-quran theme-text leading-[1.95]"
                        style={{ fontSize: `${Math.max(17, readerFontSize - 3)}px` }}
                      >
                        {step.dhikr}
                      </p>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Main Prayers Directory View
  return (
    <div className="space-y-6 animate-soft-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold theme-text">الصلاة — الواجبة والمستحبة</h1>
        <p className="text-sm theme-text-muted mt-1">
          دليل شامل لجميع الصلوات الجعفرية: الصبح والظهر والعصر والمغرب والعشاء والآيات، وصلاة الليل وجعفر الطيار والغفيلة وغيرها بالصور والخطوات
        </p>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              playSoftTap();
              setFilter(tab.id);
            }}
            className={`min-h-[42px] px-4 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition cursor-pointer flex items-center gap-2 ${
              filter === tab.id
                ? 'bg-amber-600 text-white shadow-sm'
                : 'border theme-divider theme-card theme-text-secondary hover:theme-text'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`text-xs tabular-nums ${
                filter === tab.id ? 'text-white/85' : 'theme-text-muted'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-5 h-5 theme-text-muted absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث باسم الصلاة (مثال: الليل، الكسوف، الآيات، الغفيلة، جعفر)..."
          className="w-full min-h-[46px] pr-12 pl-4 rounded-2xl border theme-divider theme-card theme-text placeholder:theme-text-muted text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
        />
      </div>

      {/* Prayer Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredPrayers.map((item) => (
          <button
            key={item.id}
            onClick={() => openPrayer(item)}
            className="rounded-3xl border theme-card p-5 text-right hover:border-amber-500/60 transition flex flex-col justify-between gap-3 cursor-pointer min-h-[138px]"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span
                  className={`font-bold ${
                    item.category === 'obligatory'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'theme-gold'
                  }`}
                >
                  {item.category === 'obligatory' ? 'واجبة' : 'غير واجبة (مستحبة)'}
                </span>
                <span className="theme-text-muted font-semibold tabular-nums">{item.rakats}</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold theme-text leading-snug">
                {item.title}
              </h2>
              <p className="text-xs theme-text-muted leading-relaxed line-clamp-2">
                {item.summary}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t theme-divider text-xs">
              <span className="theme-text-muted truncate">{item.steps.length} خطوات مصوّرة</span>
              <span className="font-bold theme-gold flex items-center gap-1 shrink-0">
                <span>طريقة الصلاة</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>
        ))}
      </div>

      {filteredPrayers.length === 0 && (
        <p className="text-center text-sm theme-text-muted py-10">
          لم يُعثر على صلاة مطابقة للبحث.
        </p>
      )}
    </div>
  );
};
