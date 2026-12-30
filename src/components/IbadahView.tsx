import React, { useMemo, useState } from 'react';
import { RotateCcw, ChevronRight, Minus, Plus, CheckCircle2, Search, Copy, Check } from 'lucide-react';
import { DUAS_LIBRARY, DuaItem, TASBIH_ZAHRA_PHASES } from '../data/duasData';
import { playPhaseChime, playSoftTap, playTasbihTick } from '../utils/uiSounds';
import { matchesArabicQuery } from '../utils/arabicSearch';

interface IbadahViewProps {
  tasbih: {
    phase: 0 | 1 | 2;
    count: number;
    totalRounds: number;
    lifetimeClicks: number;
  };
  readerFontSize: number;
  onUpdateTasbih: (next: {
    phase: 0 | 1 | 2;
    count: number;
    totalRounds: number;
    lifetimeClicks: number;
  }) => void;
  onChangeFontSize: (size: number) => void;
}

type CategoryFilter = 'tasbih' | 'taqibat' | 'duas' | 'ziyarat' | 'weekdays';

export const IbadahView: React.FC<IbadahViewProps> = ({
  tasbih,
  readerFontSize,
  onUpdateTasbih,
  onChangeFontSize,
}) => {
  const [section, setSection] = useState<CategoryFilter>('tasbih');
  const [activeDua, setActiveDua] = useState<DuaItem | null>(null);
  const [roundJustCompleted, setRoundJustCompleted] = useState(false);
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const todayWeekday = useMemo(() => new Date().getDay(), []);

  // Must stay unconditionally above any early return to satisfy React Hooks rules
  const filteredItems = useMemo(() => {
    const base = DUAS_LIBRARY.filter((d) => d.category === section);
    const q = query.trim();
    if (!q) return base;
    return base.filter((d) => matchesArabicQuery(d.title, q) || matchesArabicQuery(d.subtitle, q));
  }, [section, query]);

  const tabs: Array<{ id: CategoryFilter; label: string }> = [
    { id: 'tasbih', label: 'تسبيحة الزهراء' },
    { id: 'taqibat', label: 'التعقيبات' },
    { id: 'duas', label: 'الأدعية' },
    { id: 'ziyarat', label: 'الزيارات' },
    { id: 'weekdays', label: 'أدعية الأيام' },
  ];

  const currentPhase = TASBIH_ZAHRA_PHASES[tasbih.phase];
  const progress = Math.min(1, tasbih.count / currentPhase.target);
  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const totalInRound =
    tasbih.phase === 0
      ? tasbih.count
      : tasbih.phase === 1
        ? 34 + tasbih.count
        : 67 + tasbih.count;

  const handleTasbihTap = () => {
    setRoundJustCompleted(false);
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate(18);
      } catch {
        // ignore
      }
    }

    const nextCount = tasbih.count + 1;
    if (nextCount >= currentPhase.target) {
      if (tasbih.phase < 2) {
        playPhaseChime(false);
        onUpdateTasbih({
          phase: (tasbih.phase + 1) as 0 | 1 | 2,
          count: 0,
          totalRounds: tasbih.totalRounds,
          lifetimeClicks: tasbih.lifetimeClicks + 1,
        });
        if ('vibrate' in navigator) {
          try {
            navigator.vibrate([30, 40, 30]);
          } catch {
            // ignore
          }
        }
      } else {
        playPhaseChime(true);
        setRoundJustCompleted(true);
        onUpdateTasbih({
          phase: 0,
          count: 0,
          totalRounds: tasbih.totalRounds + 1,
          lifetimeClicks: tasbih.lifetimeClicks + 1,
        });
        if ('vibrate' in navigator) {
          try {
            navigator.vibrate([50, 50, 90]);
          } catch {
            // ignore
          }
        }
      }
    } else {
      playTasbihTick();
      onUpdateTasbih({
        ...tasbih,
        count: nextCount,
        lifetimeClicks: tasbih.lifetimeClicks + 1,
      });
    }
  };

  const handleReset = () => {
    playSoftTap();
    setRoundJustCompleted(false);
    onUpdateTasbih({
      ...tasbih,
      phase: 0,
      count: 0,
    });
  };

  // Full reading view for a selected Dua / Ziyarat / Ta'qib
  if (activeDua) {
    return (
      <div className="space-y-4 animate-soft-in">
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => {
              playSoftTap();
              setActiveDua(null);
            }}
            className="min-h-[44px] px-3.5 rounded-xl border theme-divider theme-card flex items-center gap-2 text-sm font-semibold theme-text cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
            <span>العودة</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const fullText = `${activeDua.title}\n\n${activeDua.paragraphs.join('\n\n')}`;
                if (navigator.clipboard?.writeText) {
                  navigator.clipboard.writeText(fullText).then(() => {
                    setCopiedId(activeDua.id);
                    window.setTimeout(() => setCopiedId(null), 2000);
                  }).catch(() => {});
                }
              }}
              className="min-h-[44px] px-3 rounded-xl border theme-divider theme-card flex items-center gap-1.5 text-xs font-semibold theme-text cursor-pointer"
              title="نسخ النص"
            >
              {copiedId === activeDua.id ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 theme-gold" />
                  <span className="hidden sm:inline">نسخ</span>
                </>
              )}
            </button>

            <div className="flex items-center gap-1.5 rounded-xl border theme-divider theme-card p-1">
              <button
                onClick={() => onChangeFontSize(Math.max(18, readerFontSize - 2))}
                className="w-9 h-9 rounded-lg theme-subtle flex items-center justify-center theme-text cursor-pointer"
                aria-label="تصغير الخط"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-xs font-semibold tabular-nums theme-text-muted w-8 text-center">
                {readerFontSize}
              </span>
              <button
                onClick={() => onChangeFontSize(Math.min(34, readerFontSize + 2))}
                className="w-9 h-9 rounded-lg theme-subtle flex items-center justify-center theme-text cursor-pointer"
                aria-label="تكبير الخط"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <article className="rounded-3xl border theme-card p-6 sm:p-8 space-y-5">
          <header className="text-center border-b theme-divider pb-5">
            <h1 className="text-2xl sm:text-3xl font-bold theme-text mb-1.5">
              {activeDua.title}
            </h1>
            <p className="text-xs sm:text-sm theme-text-muted">{activeDua.subtitle}</p>
          </header>

          <div
            className="space-y-5 font-quran theme-text text-right max-w-3xl mx-auto"
            style={{ fontSize: `${readerFontSize}px` }}
          >
            {activeDua.paragraphs.map((p, i) => (
              <p key={i} className="leading-[2.2]">
                {p}
              </p>
            ))}
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-soft-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold theme-text">الأدعية وزيارات الأئمة (ع)</h1>
        <p className="text-sm theme-text-muted mt-1">
          تسبيحة الزهراء، دعاء الصباح وكميل والتوسل والعهد، زيارات الأئمة الأطهار، وأدعية الأيام السبعة
        </p>
      </div>

      {/* Interactive Segmented Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              playSoftTap();
              setSection(tab.id);
              setQuery('');
            }}
            className={`min-h-[42px] px-4 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
              section === tab.id
                ? 'bg-amber-600 text-white shadow-sm'
                : 'border theme-divider theme-card theme-text-secondary hover:theme-text'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tasbih al-Zahra Interactive Counter */}
      {section === 'tasbih' && (
        <div className="rounded-3xl border theme-card p-6 sm:p-8 flex flex-col items-center text-center">
          {/* Phase Steps Indicator */}
          <div className="grid grid-cols-3 gap-2 w-full max-w-md mb-6">
            {TASBIH_ZAHRA_PHASES.map((p, idx) => {
              const active = tasbih.phase === idx;
              const completed = tasbih.phase > idx;
              return (
                <button
                  key={p.label}
                  onClick={() => {
                    playSoftTap();
                    onUpdateTasbih({ ...tasbih, phase: idx as 0 | 1 | 2, count: 0 });
                  }}
                  className={`py-2.5 px-2 rounded-2xl border text-center transition cursor-pointer ${
                    active
                      ? 'border-amber-500/60 theme-gold-bg theme-gold'
                      : completed
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'theme-divider theme-subtle theme-text-muted'
                  }`}
                >
                  <span className="block text-xs sm:text-sm font-bold">{p.label}</span>
                  <span className="block text-[11px] tabular-nums mt-0.5">{p.target}</span>
                </button>
              );
            })}
          </div>

          {/* Big Tactile SVG Circular Ring Tap Button */}
          <button
            onClick={handleTasbihTap}
            className="relative w-60 h-60 sm:w-64 sm:h-64 rounded-full flex items-center justify-center active:scale-[0.97] transition-transform cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            aria-label={`اضغط للتسبيح: ${currentPhase.label}`}
          >
            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 220 220">
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.12"
                strokeWidth="10"
              />
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="#d4a038"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-200"
              />
            </svg>

            <div className="flex flex-col items-center justify-center px-4">
              <span className="font-quran text-3xl sm:text-4xl font-bold theme-text mb-1">
                {currentPhase.label}
              </span>
              <span className="text-5xl font-extrabold tabular-nums theme-gold leading-none my-1">
                {tasbih.count}
              </span>
              <span className="text-xs theme-text-muted tabular-nums">
                من {currentPhase.target} · المجموع {totalInRound}/100
              </span>
            </div>
          </button>

          {roundJustCompleted && (
            <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400 animate-soft-in">
              <CheckCircle2 className="w-5 h-5" />
              <span>تقبّل الله طاعتك — أتممت تسبيحة الزهراء (ع)</span>
            </div>
          )}

          <p className="mt-4 text-xs theme-text-muted max-w-md leading-relaxed">
            {currentPhase.virtue} — اضغط على الدائرة في كل تسبيحة وسينتقل العداد تلقائياً إلى الذكر التالي.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-6 border-t theme-divider pt-5 w-full max-w-md">
            <div>
              <span className="block text-xl font-bold tabular-nums theme-text">
                {tasbih.totalRounds}
              </span>
              <span className="text-xs theme-text-muted">تسبيحة مكتملة</span>
            </div>
            <div>
              <span className="block text-xl font-bold tabular-nums theme-text">
                {tasbih.lifetimeClicks}
              </span>
              <span className="text-xs theme-text-muted">إجمالي الأذكار</span>
            </div>
            <button
              onClick={handleReset}
              className="min-h-[44px] px-4 rounded-xl border theme-divider theme-subtle hover:opacity-85 flex items-center gap-2 text-xs font-semibold theme-text cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>تصفير الدورة</span>
            </button>
          </div>
        </div>
      )}

      {/* Duas / Taqibat / Ziyarat List */}
      {section !== 'tasbih' && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-5 h-5 theme-text-muted absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث باسم الدعاء أو الإمام (مثال: الصباح، الرضا، الكاظم)..."
              className="w-full min-h-[46px] pr-12 pl-4 rounded-2xl border theme-divider theme-card theme-text placeholder:theme-text-muted text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredItems.map((item) => {
              const isTodayDua = item.weekdayIndex === todayWeekday;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    playSoftTap();
                    setActiveDua(item);
                  }}
                  className={`rounded-3xl border p-5 text-right hover:border-amber-500/50 transition flex flex-col justify-between gap-3 cursor-pointer min-h-[116px] ${
                    isTodayDua ? 'border-amber-500/60 theme-gold-bg' : 'theme-card'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base sm:text-lg font-bold theme-text leading-snug">
                        {item.title}
                      </h2>
                      {isTodayDua && (
                        <span className="text-[11px] font-bold theme-gold shrink-0">
                          اليوم
                        </span>
                      )}
                    </div>
                    <p className="text-xs theme-text-muted mt-1.5 leading-relaxed">
                      {item.subtitle}
                    </p>
                  </div>
                  <span className="text-xs font-semibold theme-gold">قراءة النص</span>
                </button>
              );
            })}
          </div>
          {filteredItems.length === 0 && (
            <p className="text-center text-sm theme-text-muted py-10">
              لم يُعثر على نص مطابق للبحث.
            </p>
          )}
        </div>
      )}
    </div>
  );
};
