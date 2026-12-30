import { getSurahFromOfflineDB, saveSurahToOfflineDB } from '../utils/quranOfflineDB';

export interface SurahMeta {
  number: number;
  name: string;
  revelationType: 'مكية' | 'مدنية';
  ayahs: number;
}

export interface SurahContent {
  number: number;
  name: string;
  bismillah: boolean;
  verses: Array<{ number: number; text: string }>;
}

// Complete index of all 114 Surahs of the Holy Quran
export const SURAH_INDEX: SurahMeta[] = [
  { number: 1, name: 'الفاتحة', revelationType: 'مكية', ayahs: 7 },
  { number: 2, name: 'البقرة', revelationType: 'مدنية', ayahs: 286 },
  { number: 3, name: 'آل عمران', revelationType: 'مدنية', ayahs: 200 },
  { number: 4, name: 'النساء', revelationType: 'مدنية', ayahs: 176 },
  { number: 5, name: 'المائدة', revelationType: 'مدنية', ayahs: 120 },
  { number: 6, name: 'الأنعام', revelationType: 'مكية', ayahs: 165 },
  { number: 7, name: 'الأعراف', revelationType: 'مكية', ayahs: 206 },
  { number: 8, name: 'الأنفال', revelationType: 'مدنية', ayahs: 75 },
  { number: 9, name: 'التوبة', revelationType: 'مدنية', ayahs: 129 },
  { number: 10, name: 'يونس', revelationType: 'مكية', ayahs: 109 },
  { number: 11, name: 'هود', revelationType: 'مكية', ayahs: 123 },
  { number: 12, name: 'يوسف', revelationType: 'مكية', ayahs: 111 },
  { number: 13, name: 'الرعد', revelationType: 'مدنية', ayahs: 43 },
  { number: 14, name: 'إبراهيم', revelationType: 'مكية', ayahs: 52 },
  { number: 15, name: 'الحجر', revelationType: 'مكية', ayahs: 99 },
  { number: 16, name: 'النحل', revelationType: 'مكية', ayahs: 128 },
  { number: 17, name: 'الإسراء', revelationType: 'مكية', ayahs: 111 },
  { number: 18, name: 'الكهف', revelationType: 'مكية', ayahs: 110 },
  { number: 19, name: 'مريم', revelationType: 'مكية', ayahs: 98 },
  { number: 20, name: 'طه', revelationType: 'مكية', ayahs: 135 },
  { number: 21, name: 'الأنبياء', revelationType: 'مكية', ayahs: 112 },
  { number: 22, name: 'الحج', revelationType: 'مدنية', ayahs: 78 },
  { number: 23, name: 'المؤمنون', revelationType: 'مكية', ayahs: 118 },
  { number: 24, name: 'النور', revelationType: 'مدنية', ayahs: 64 },
  { number: 25, name: 'الفرقان', revelationType: 'مكية', ayahs: 77 },
  { number: 26, name: 'الشعراء', revelationType: 'مكية', ayahs: 227 },
  { number: 27, name: 'النمل', revelationType: 'مكية', ayahs: 93 },
  { number: 28, name: 'القصص', revelationType: 'مكية', ayahs: 88 },
  { number: 29, name: 'العنكبوت', revelationType: 'مكية', ayahs: 69 },
  { number: 30, name: 'الروم', revelationType: 'مكية', ayahs: 60 },
  { number: 31, name: 'لقمان', revelationType: 'مكية', ayahs: 34 },
  { number: 32, name: 'السجدة', revelationType: 'مكية', ayahs: 30 },
  { number: 33, name: 'الأحزاب', revelationType: 'مدنية', ayahs: 73 },
  { number: 34, name: 'سبأ', revelationType: 'مكية', ayahs: 54 },
  { number: 35, name: 'فاطر', revelationType: 'مكية', ayahs: 45 },
  { number: 36, name: 'يس', revelationType: 'مكية', ayahs: 83 },
  { number: 37, name: 'الصافات', revelationType: 'مكية', ayahs: 182 },
  { number: 38, name: 'ص', revelationType: 'مكية', ayahs: 88 },
  { number: 39, name: 'الزمر', revelationType: 'مكية', ayahs: 75 },
  { number: 40, name: 'غافر', revelationType: 'مكية', ayahs: 85 },
  { number: 41, name: 'فصلت', revelationType: 'مكية', ayahs: 54 },
  { number: 42, name: 'الشورى', revelationType: 'مكية', ayahs: 53 },
  { number: 43, name: 'الزخرف', revelationType: 'مكية', ayahs: 89 },
  { number: 44, name: 'الدخان', revelationType: 'مكية', ayahs: 59 },
  { number: 45, name: 'الجاثية', revelationType: 'مكية', ayahs: 37 },
  { number: 46, name: 'الأحقاف', revelationType: 'مكية', ayahs: 35 },
  { number: 47, name: 'محمد', revelationType: 'مدنية', ayahs: 38 },
  { number: 48, name: 'الفتح', revelationType: 'مدنية', ayahs: 29 },
  { number: 49, name: 'الحجرات', revelationType: 'مدنية', ayahs: 18 },
  { number: 50, name: 'ق', revelationType: 'مكية', ayahs: 45 },
  { number: 51, name: 'الذاريات', revelationType: 'مكية', ayahs: 60 },
  { number: 52, name: 'الطور', revelationType: 'مكية', ayahs: 49 },
  { number: 53, name: 'النجم', revelationType: 'مكية', ayahs: 62 },
  { number: 54, name: 'القمر', revelationType: 'مكية', ayahs: 55 },
  { number: 55, name: 'الرحمن', revelationType: 'مدنية', ayahs: 78 },
  { number: 56, name: 'الواقعة', revelationType: 'مكية', ayahs: 96 },
  { number: 57, name: 'الحديد', revelationType: 'مدنية', ayahs: 29 },
  { number: 58, name: 'المجادلة', revelationType: 'مدنية', ayahs: 22 },
  { number: 59, name: 'الحشر', revelationType: 'مدنية', ayahs: 24 },
  { number: 60, name: 'الممتحنة', revelationType: 'مدنية', ayahs: 13 },
  { number: 61, name: 'الصف', revelationType: 'مدنية', ayahs: 14 },
  { number: 62, name: 'الجمعة', revelationType: 'مدنية', ayahs: 11 },
  { number: 63, name: 'المنافقون', revelationType: 'مدنية', ayahs: 11 },
  { number: 64, name: 'التغابن', revelationType: 'مدنية', ayahs: 18 },
  { number: 65, name: 'الطلاق', revelationType: 'مدنية', ayahs: 12 },
  { number: 66, name: 'التحريم', revelationType: 'مدنية', ayahs: 12 },
  { number: 67, name: 'الملك', revelationType: 'مكية', ayahs: 30 },
  { number: 68, name: 'القلم', revelationType: 'مكية', ayahs: 52 },
  { number: 69, name: 'الحاقة', revelationType: 'مكية', ayahs: 52 },
  { number: 70, name: 'المعارج', revelationType: 'مكية', ayahs: 44 },
  { number: 71, name: 'نوح', revelationType: 'مكية', ayahs: 28 },
  { number: 72, name: 'الجن', revelationType: 'مكية', ayahs: 28 },
  { number: 73, name: 'المزمل', revelationType: 'مكية', ayahs: 20 },
  { number: 74, name: 'المدثر', revelationType: 'مكية', ayahs: 56 },
  { number: 75, name: 'القيامة', revelationType: 'مكية', ayahs: 40 },
  { number: 76, name: 'الإنسان', revelationType: 'مدنية', ayahs: 31 },
  { number: 77, name: 'المرسلات', revelationType: 'مكية', ayahs: 50 },
  { number: 78, name: 'النبأ', revelationType: 'مكية', ayahs: 40 },
  { number: 79, name: 'النازعات', revelationType: 'مكية', ayahs: 46 },
  { number: 80, name: 'عبس', revelationType: 'مكية', ayahs: 42 },
  { number: 81, name: 'التكوير', revelationType: 'مكية', ayahs: 29 },
  { number: 82, name: 'الانفطار', revelationType: 'مكية', ayahs: 19 },
  { number: 83, name: 'المطففين', revelationType: 'مكية', ayahs: 36 },
  { number: 84, name: 'الانشقاق', revelationType: 'مكية', ayahs: 25 },
  { number: 85, name: 'البروج', revelationType: 'مكية', ayahs: 22 },
  { number: 86, name: 'الطارق', revelationType: 'مكية', ayahs: 17 },
  { number: 87, name: 'الأعلى', revelationType: 'مكية', ayahs: 19 },
  { number: 88, name: 'الغاشية', revelationType: 'مكية', ayahs: 26 },
  { number: 89, name: 'الفجر', revelationType: 'مكية', ayahs: 30 },
  { number: 90, name: 'البلد', revelationType: 'مكية', ayahs: 20 },
  { number: 91, name: 'الشمس', revelationType: 'مكية', ayahs: 15 },
  { number: 92, name: 'الليل', revelationType: 'مكية', ayahs: 21 },
  { number: 93, name: 'الضحى', revelationType: 'مكية', ayahs: 11 },
  { number: 94, name: 'الشرح', revelationType: 'مكية', ayahs: 8 },
  { number: 95, name: 'التين', revelationType: 'مكية', ayahs: 8 },
  { number: 96, name: 'العلق', revelationType: 'مكية', ayahs: 19 },
  { number: 97, name: 'القدر', revelationType: 'مكية', ayahs: 5 },
  { number: 98, name: 'البينة', revelationType: 'مدنية', ayahs: 8 },
  { number: 99, name: 'الزلزلة', revelationType: 'مدنية', ayahs: 8 },
  { number: 100, name: 'العاديات', revelationType: 'مكية', ayahs: 11 },
  { number: 101, name: 'القارعة', revelationType: 'مكية', ayahs: 11 },
  { number: 102, name: 'التكاثر', revelationType: 'مكية', ayahs: 8 },
  { number: 103, name: 'العصر', revelationType: 'مكية', ayahs: 3 },
  { number: 104, name: 'الهمزة', revelationType: 'مكية', ayahs: 9 },
  { number: 105, name: 'الفيل', revelationType: 'مكية', ayahs: 5 },
  { number: 106, name: 'قريش', revelationType: 'مكية', ayahs: 4 },
  { number: 107, name: 'الماعون', revelationType: 'مكية', ayahs: 7 },
  { number: 108, name: 'الكوثر', revelationType: 'مكية', ayahs: 3 },
  { number: 109, name: 'الكافرون', revelationType: 'مكية', ayahs: 6 },
  { number: 110, name: 'النصر', revelationType: 'مدنية', ayahs: 3 },
  { number: 111, name: 'المسد', revelationType: 'مكية', ayahs: 5 },
  { number: 112, name: 'الإخلاص', revelationType: 'مكية', ayahs: 4 },
  { number: 113, name: 'الفلق', revelationType: 'مكية', ayahs: 5 },
  { number: 114, name: 'الناس', revelationType: 'مكية', ayahs: 6 },
];

// Built-in offline texts for essential everyday Surahs
export const OFFLINE_SURAHS: Record<number, SurahContent> = {
  1: {
    number: 1,
    name: 'سورة الفاتحة',
    bismillah: false,
    verses: [
      { number: 1, text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ' },
      { number: 2, text: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ' },
      { number: 3, text: 'الرَّحْمَٰنِ الرَّحِيمِ' },
      { number: 4, text: 'مَالِكِ يَوْمِ الدِّينِ' },
      { number: 5, text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ' },
      { number: 6, text: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ' },
      { number: 7, text: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ' },
    ],
  },
  97: {
    number: 97,
    name: 'سورة القدر',
    bismillah: true,
    verses: [
      { number: 1, text: 'إِنَّا أَنزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ' },
      { number: 2, text: 'وَمَا أَدْرَاكَ مَا لَيْلَةُ الْقَدْرِ' },
      { number: 3, text: 'لَيْلَةُ الْقَدْرِ خَيْرٌ مِّنْ أَلْفِ شَهْرٍ' },
      { number: 4, text: 'تَنَزَّلُ الْمَلَائِكَةُ وَالرُّوحُ فِيهَا بِإِذْنِ رَبِّهِم مِّن كُلِّ أَمْرٍ' },
      { number: 5, text: 'سَلَامٌ هِيَ حَتَّىٰ مَطْلَعِ الْفَجْرِ' },
    ],
  },
  103: {
    number: 103,
    name: 'سورة العصر',
    bismillah: true,
    verses: [
      { number: 1, text: 'وَالْعَصْرِ' },
      { number: 2, text: 'إِنَّ الْإِنسَانَ لَفِي خُسْرٍ' },
      { number: 3, text: 'إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ' },
    ],
  },
  108: {
    number: 108,
    name: 'سورة الكوثر',
    bismillah: true,
    verses: [
      { number: 1, text: 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ' },
      { number: 2, text: 'فَصَلِّ لِرَبِّكَ وَانْحَرْ' },
      { number: 3, text: 'إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ' },
    ],
  },
  112: {
    number: 112,
    name: 'سورة الإخلاص',
    bismillah: true,
    verses: [
      { number: 1, text: 'قُلْ هُوَ اللَّهُ أَحَدٌ' },
      { number: 2, text: 'اللَّهُ الصَّمَدُ' },
      { number: 3, text: 'لَمْ يَلِدْ وَلَمْ يُولَدْ' },
      { number: 4, text: 'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ' },
    ],
  },
  113: {
    number: 113,
    name: 'سورة الفلق',
    bismillah: true,
    verses: [
      { number: 1, text: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ' },
      { number: 2, text: 'مِن شَرِّ مَا خَلَقَ' },
      { number: 3, text: 'وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ' },
      { number: 4, text: 'وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ' },
      { number: 5, text: 'وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ' },
    ],
  },
  114: {
    number: 114,
    name: 'سورة الناس',
    bismillah: true,
    verses: [
      { number: 1, text: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ' },
      { number: 2, text: 'مَلِكِ النَّاسِ' },
      { number: 3, text: 'إِلَٰهِ النَّاسِ' },
      { number: 4, text: 'مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ' },
      { number: 5, text: 'الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ' },
      { number: 6, text: 'مِنَ الْجِنَّةِ وَالنَّاسِ' },
    ],
  },
};

interface BundledSurah {
  n: number;
  name: string;
  b: 0 | 1;
  v: string[];
}

let bundledQuranCache: BundledSurah[] | null = null;
let bundledQuranPromise: Promise<BundledSurah[]> | null = null;

async function loadBundledQuran(): Promise<BundledSurah[]> {
  if (bundledQuranCache) return bundledQuranCache;
  if (!bundledQuranPromise) {
    bundledQuranPromise = fetch('/data/quran-uthmani.json')
      .then((res) => {
        if (!res.ok) throw new Error('local-quran-missing');
        return res.json() as Promise<BundledSurah[]>;
      })
      .then((data) => {
        bundledQuranCache = data;
        return data;
      })
      .catch((err) => {
        bundledQuranPromise = null;
        throw err;
      });
  }
  return bundledQuranPromise;
}

export async function fetchSurahText(surahNumber: number): Promise<SurahContent> {
  // 1) Read from the complete 114-Surah Quran bundled inside the app (100% offline)
  try {
    const allSurahs = await loadBundledQuran();
    const match = allSurahs.find((s) => s.n === surahNumber);
    if (match && Array.isArray(match.v) && match.v.length > 0) {
      const content: SurahContent = {
        number: match.n,
        name: match.name,
        bismillah: match.b === 1,
        verses: match.v.map((text, idx) => ({ number: idx + 1, text })),
      };
      // Mirror quietly to IndexedDB as an extra local backup
      saveSurahToOfflineDB(content).catch(() => {});
      return content;
    }
  } catch {
    // Fallback to IndexedDB or built-in essentials below
  }

  // 2) IndexedDB local store fallback
  const idbSurah = await getSurahFromOfflineDB(surahNumber);
  if (idbSurah) {
    return idbSurah;
  }

  // 3) Legacy built-in offline essential Surahs
  if (OFFLINE_SURAHS[surahNumber]) {
    return OFFLINE_SURAHS[surahNumber];
  }

  throw new Error('تعذر فتح السورة حالياً من الملفات المحلية داخل التطبيق.');
}

