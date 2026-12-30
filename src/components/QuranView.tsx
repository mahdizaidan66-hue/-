import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  ChevronRight,
  Loader2,
  Minus,
  Plus,
  Search,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  fetchSurahText,
  SURAH_INDEX,
  SurahContent,
  SurahMeta,
} from '../data/quranData';
import { playSoftTap } from '../utils/uiSounds';
import { matchesArabicQuery } from '../utils/arabicSearch';

interface QuranViewProps {
  readerFontSize: number;
  bookmarks: Array<{ surah: number; ayah: number; name: string; savedAt: string }>;
  onChangeFontSize: (size: number) => void;
  onToggleBookmark: (surah: number, ayah: number, name: string) => void;
}

export const QuranView: React.FC<QuranViewProps> = ({
  readerFontSize,
  bookmarks,
  onChangeFontSize,
  onToggleBookmark,
}) => {
  const [query, setQuery] = useState('');
  const [activeMeta, setActiveMeta] = useState<SurahMeta | null>(null);
  const [content, setContent] = useState<SurahContent | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scrollToAyah, setScrollToAyah] = useState<number | null>(null);

  const filteredSurahs = useMemo(() => {
    const q = query.trim();
    if (!q) return SURAH_INDEX;
    return SURAH_INDEX.filter(
      (s) => matchesArabicQuery(s.name, q) || String(s.number) === q
    );
  }, [query]);

  useEffect(() => {
    if (!content || !scrollToAyah) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`ayah-${content.number}-${scrollToAyah}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      setScrollToAyah(null);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [content, scrollToAyah]);

  const openSurah = async (meta: SurahMeta, targetAyah?: number) => {
    playSoftTap();
    setActiveMeta(meta);
    setContent(null);
    setError(null);
    setScrollToAyah(targetAyah ?? null);
    setLoading(true);
    try {
      const data = await fetchSurahText(meta.number);
      setContent(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'تعذر تحميل نص السورة. يرجى المحاولة لاحقاً.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (activeMeta) {
    return (
      <div className="space-y-4 animate-soft-in">
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => {
              playSoftTap();
              setActiveMeta(null);
              setContent(null);
              setError(null);
            }}
            className="min-h-[44px] px-3.5 rounded-xl border theme-divider theme-card flex items-center gap-2 text-sm font-semibold theme-text cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
            <span>فهرس السور</span>
          </button>

          <div className="flex items-center gap-1.5 rounded-xl border theme-divider theme-card p-1">
            <button
              onClick={() => onChangeFontSize(Math.max(18, readerFontSize - 2))}
              className="w-9 h-9 rounded-lg theme-subtle flex items-center justify-center theme-text cursor-pointer"
              aria-label="تصغير خط المصحف"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold tabular-nums theme-text-muted w-8 text-center">
              {readerFontSize}
            </span>
            <button
              onClick={() => onChangeFontSize(Math.min(36, readerFontSize + 2))}
              className="w-9 h-9 rounded-lg theme-subtle flex items-center justify-center theme-text cursor-pointer"
              aria-label="تكبير خط المصحف"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <article className="mushaf-sheet rounded-3xl border p-6 sm:p-8 shadow-sm">
          <header className="text-center border-b mushaf-divider pb-5 mb-6">
            <h1 className="font-quran text-3xl sm:text-4xl font-bold mushaf-text">
              سورة {activeMeta.name}
            </h1>
            <p className="text-xs mushaf-muted mt-1.5">
              سورة {activeMeta.revelationType} · {activeMeta.ayahs} آية · ترتيبها {activeMeta.number}
            </p>
          </header>

          {loading && (
            <div className="py-16 flex flex-col items-center justify-center gap-3 mushaf-muted">
              <Loader2 className="w-7 h-7 animate-spin mushaf-accent" />
              <p className="text-sm">جارٍ فتح السورة...</p>
            </div>
          )}

          {error && (
            <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
              <AlertCircle className="w-8 h-8 text-amber-600" />
              <p className="text-sm mushaf-text max-w-sm">{error}</p>
              <button
                onClick={() => openSurah(activeMeta)}
                className="min-h-[42px] px-5 rounded-xl bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700 transition cursor-pointer"
              >
                إعادة المحاولة
              </button>
            </div>
          )}

          {content && (
            <div className="max-w-3xl mx-auto">
              {content.bismillah && (
                <p className="font-quran text-2xl sm:text-3xl text-center mushaf-accent mb-6">
                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                </p>
              )}

              <div
                className="font-quran mushaf-text text-justify leading-[2.45]"
                style={{ fontSize: `${readerFontSize}px` }}
              >
                {content.verses.map((v) => {
                  const isMarked = bookmarks.some(
                    (b) => b.surah === activeMeta.number && b.ayah === v.number
                  );
                  return (
                    <span
                      key={v.number}
                      id={`ayah-${activeMeta.number}-${v.number}`}
                      onClick={() => onToggleBookmark(activeMeta.number, v.number, activeMeta.name)}
                      className={`cursor-pointer rounded-md px-1 transition ${
                        isMarked ? 'mushaf-marked' : 'mushaf-hover'
                      }`}
                      title="اضغط لحفظ علامة عند هذه الآية"
                    >
                      {v.text}{' '}
                      <span className="inline-flex items-center justify-center text-[0.72em] mushaf-accent font-sans tabular-nums mx-0.5">
                        ﴿{v.number}﴾
                      </span>{' '}
                    </span>
                  );
                })}
              </div>

              <p className="text-center text-xs mushaf-muted mt-8 pt-4 border-t mushaf-divider">
                اضغط على أي آية لوضع علامة مرجعية · جميع السور الـ 114 مدمجة داخل التطبيق بدون إنترنت
              </p>
            </div>
          )}
        </article>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-soft-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold theme-text">القرآن الكريم</h1>
        <p className="text-sm theme-text-muted mt-1">
          مصحف كامل يضم جميع السور الـ 114 (6,236 آية) مدمجاً داخل التطبيق للعمل بدون إنترنت
        </p>
      </div>

      {/* Bundled Offline Status Line */}
      <div className="rounded-2xl border theme-card px-4 py-3.5 flex items-center gap-3">
        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <p className="text-xs sm:text-sm font-semibold theme-text">
          المصحف الشريف كاملاً (114 سورة) محفوظ داخل التطبيق ويعمل بدون اتصال بالإنترنت.
        </p>
      </div>

      {/* Saved Bookmarks */}
      {bookmarks.length > 0 && (
        <div className="rounded-2xl border theme-card p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold theme-gold">
            <Bookmark className="w-4 h-4" />
            <span>العلامات المرجعية</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {bookmarks.slice(0, 5).map((bm) => {
              const meta = SURAH_INDEX.find((s) => s.number === bm.surah);
              if (!meta) return null;
              return (
                <button
                  key={`${bm.surah}-${bm.ayah}`}
                  onClick={() => openSurah(meta, bm.ayah)}
                  className="min-h-[38px] px-3.5 rounded-xl border theme-divider theme-subtle text-xs font-semibold theme-text hover:opacity-85 cursor-pointer"
                >
                  سورة {bm.name} · آية {bm.ayah}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-5 h-5 theme-text-muted absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث باسم السورة أو رقمها..."
          className="w-full min-h-[48px] pr-12 pl-4 rounded-2xl border theme-divider theme-card theme-text placeholder:theme-text-muted text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
        />
      </div>

      {/* Surah Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredSurahs.map((surah) => (
          <button
            key={surah.number}
            onClick={() => openSurah(surah)}
            className="rounded-2xl border theme-card px-4 py-3.5 flex items-center justify-between gap-3 hover:border-amber-500/45 transition text-right cursor-pointer min-h-[64px]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="w-10 h-10 rounded-xl theme-subtle flex items-center justify-center text-sm font-bold tabular-nums theme-gold shrink-0">
                {surah.number}
              </span>
              <div className="min-w-0">
                <span className="block font-quran text-xl font-bold theme-text leading-none">
                  {surah.name}
                </span>
                <span className="block text-[11px] theme-text-muted mt-1">
                  {surah.revelationType} · {surah.ayahs} آية
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 theme-text-muted rotate-180 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
};
