export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type ExtendedTimeKey = 'imsak' | 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'sunset' | 'maghrib' | 'isha' | 'midnight';

export type CalculationMethod = 'tehran' | 'qom';

export type ThemeMode = 'auto' | 'light' | 'dark';

export type TabKey = 'home' | 'prayers' | 'ibadah' | 'quran' | 'qibla' | 'settings';

export type BackgroundScene = 'fajr' | 'dhuhr' | 'maghrib' | 'isha';

export type BgMode = 'nature' | 'color' | 'gallery';

export type PoseKey = 'takbir' | 'qunoot' | 'ruku' | 'sujud' | 'tashahhud';

export const POSE_IMAGES: Record<PoseKey, string> = {
  takbir: '/src/assets/images/pose_takbir_1798595888556.jpg',
  qunoot: '/src/assets/images/pose_qunoot_1798595889632.jpg',
  ruku: '/src/assets/images/pose_ruku_1798595888773.jpg',
  sujud: '/src/assets/images/pose_sujud_1798595889922.jpg',
  tashahhud: '/src/assets/images/pose_tashahhud_1798595890114.jpg',
};

export const POSE_LABELS: Record<PoseKey, string> = {
  takbir: 'القيام وتكبيرة الإحرام',
  qunoot: 'القنوت',
  ruku: 'الركوع',
  sujud: 'السجود على التربة الحسينية',
  tashahhud: 'التشهد والتسليم',
};

export const OATH_TEXT =
  'أقسم بالله العلي العظيم وبنبيه محمد وإمامه علي أني صليت الصلاة الواجبة عليّ';

export const SCENE_IMAGES: Record<BackgroundScene, string> = {
  fajr: '/src/assets/images/bg_fajr_1798594360552.jpg',
  dhuhr: '/src/assets/images/bg_dhuhr_1798594361370.jpg',
  maghrib: '/src/assets/images/bg_maghrib_1798594360757.jpg',
  isha: '/src/assets/images/bg_isha_1798594360719.jpg',
};

export const SCENE_GRADIENTS: Record<BackgroundScene, string> = {
  fajr: 'linear-gradient(160deg, #1d2842 0%, #5b4965 52%, #c98f7a 100%)',
  dhuhr: 'linear-gradient(160deg, #1f6fa5 0%, #529fc8 50%, #5f8c67 100%)',
  maghrib: 'linear-gradient(160deg, #272238 0%, #6f4552 48%, #c97b42 100%)',
  isha: 'linear-gradient(160deg, #07151a 0%, #0f2c36 55%, #173440 100%)',
};

export const SCENE_LABELS: Record<BackgroundScene, string> = {
  fajr: 'أفق الفجر',
  dhuhr: 'إشراقة النهار',
  maghrib: 'سكينة الغروب',
  isha: 'هدوء الليل',
};

export const PRAYER_NAMES: Record<ExtendedTimeKey, string> = {
  imsak: 'الإمساك',
  fajr: 'صلاة الصبح',
  sunrise: 'الشروق',
  dhuhr: 'صلاة الظهر',
  asr: 'صلاة العصر',
  sunset: 'الغروب',
  maghrib: 'صلاة المغرب',
  isha: 'صلاة العشاء',
  midnight: 'منتصف الليل',
};

export const OBLIGATORY_PRAYERS: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export interface CityPreset {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  tzOffsetMinutes?: number; // If omitted, use browser local timezone
}

export const CITY_PRESETS: CityPreset[] = [
  { id: 'najaf', name: 'النجف الأشرف', country: 'العراق', lat: 31.9963, lng: 44.3148, tzOffsetMinutes: 180 },
  { id: 'karbala', name: 'كربلاء المقدسة', country: 'العراق', lat: 32.616, lng: 44.0249, tzOffsetMinutes: 180 },
  { id: 'baghdad', name: 'بغداد', country: 'العراق', lat: 33.3152, lng: 44.3661, tzOffsetMinutes: 180 },
  { id: 'basra', name: 'البصرة', country: 'العراق', lat: 30.5085, lng: 47.7804, tzOffsetMinutes: 180 },
  { id: 'samarra', name: 'سامراء المقدسة', country: 'العراق', lat: 34.1959, lng: 43.8857, tzOffsetMinutes: 180 },
  { id: 'kadhimiya', name: 'الكاظمية المقدسة', country: 'العراق', lat: 33.3799, lng: 44.3375, tzOffsetMinutes: 180 },
  { id: 'hilla', name: 'الحلة (بابل)', country: 'العراق', lat: 32.4721, lng: 44.4384, tzOffsetMinutes: 180 },
  { id: 'nasiriyah', name: 'الناصرية', country: 'العراق', lat: 31.0579, lng: 46.2573, tzOffsetMinutes: 180 },
  { id: 'amarah', name: 'العمارة', country: 'العراق', lat: 31.8356, lng: 47.1448, tzOffsetMinutes: 180 },
  { id: 'diwaniyah', name: 'الديوانية', country: 'العراق', lat: 31.9929, lng: 44.9255, tzOffsetMinutes: 180 },
  { id: 'kut', name: 'الكوت', country: 'العراق', lat: 32.5128, lng: 45.8182, tzOffsetMinutes: 180 },
  { id: 'mosul', name: 'الموصل', country: 'العراق', lat: 36.3489, lng: 43.1577, tzOffsetMinutes: 180 },
  { id: 'kirkuk', name: 'كركوك', country: 'العراق', lat: 35.4681, lng: 44.3922, tzOffsetMinutes: 180 },
  { id: 'qom', name: 'قم المقدسة', country: 'إيران', lat: 34.6399, lng: 50.8759, tzOffsetMinutes: 210 },
  { id: 'mashhad', name: 'مشهد المقدسة', country: 'إيران', lat: 36.288, lng: 59.6157, tzOffsetMinutes: 210 },
  { id: 'tehran', name: 'طهران', country: 'إيران', lat: 35.6892, lng: 51.389, tzOffsetMinutes: 210 },
  { id: 'isfahan', name: 'أصفهان', country: 'إيران', lat: 32.6539, lng: 51.666, tzOffsetMinutes: 210 },
  { id: 'shiraz', name: 'شيراز', country: 'إيران', lat: 29.5918, lng: 52.5837, tzOffsetMinutes: 210 },
  { id: 'ahvaz', name: 'الأهواز', country: 'إيران', lat: 31.3183, lng: 48.6706, tzOffsetMinutes: 210 },
  { id: 'beirut', name: 'بيروت', country: 'لبنان', lat: 33.8938, lng: 35.5018, tzOffsetMinutes: 120 },
  { id: 'tyre', name: 'صور', country: 'لبنان', lat: 33.2705, lng: 35.2038, tzOffsetMinutes: 120 },
  { id: 'baalbek', name: 'بعلبك', country: 'لبنان', lat: 34.0047, lng: 36.211, tzOffsetMinutes: 120 },
  { id: 'nabatieh', name: 'النبطية', country: 'لبنان', lat: 33.3772, lng: 35.4836, tzOffsetMinutes: 120 },
  { id: 'manama', name: 'المنامة', country: 'البحرين', lat: 26.2285, lng: 50.586, tzOffsetMinutes: 180 },
  { id: 'qatif', name: 'القطيف', country: 'السعودية', lat: 26.5196, lng: 50.0115, tzOffsetMinutes: 180 },
  { id: 'ahsa', name: 'الأحساء', country: 'السعودية', lat: 25.3833, lng: 49.5867, tzOffsetMinutes: 180 },
  { id: 'madinah', name: 'المدينة المنورة', country: 'السعودية', lat: 24.4672, lng: 39.6112, tzOffsetMinutes: 180 },
  { id: 'makkah', name: 'مكة المكرمة', country: 'السعودية', lat: 21.4225, lng: 39.8262, tzOffsetMinutes: 180 },
  { id: 'riyadh', name: 'الرياض', country: 'السعودية', lat: 24.7136, lng: 46.6753, tzOffsetMinutes: 180 },
  { id: 'kuwait', name: 'مدينة الكويت', country: 'الكويت', lat: 29.3759, lng: 47.9774, tzOffsetMinutes: 180 },
  { id: 'doha', name: 'الدوحة', country: 'قطر', lat: 25.2854, lng: 51.531, tzOffsetMinutes: 180 },
  { id: 'dubai', name: 'دبي', country: 'الإمارات', lat: 25.2048, lng: 55.2708, tzOffsetMinutes: 240 },
  { id: 'muscat', name: 'مسقط', country: 'عُمان', lat: 23.588, lng: 58.3829, tzOffsetMinutes: 240 },
  { id: 'damascus', name: 'دمشق', country: 'سوريا', lat: 33.5138, lng: 36.2765, tzOffsetMinutes: 180 },
  { id: 'amman', name: 'عمّان', country: 'الأردن', lat: 31.9454, lng: 35.9284, tzOffsetMinutes: 180 },
  { id: 'cairo', name: 'القاهرة', country: 'مصر', lat: 30.0444, lng: 31.2357, tzOffsetMinutes: 120 },
  { id: 'istanbul', name: 'إسطنبول', country: 'تركيا', lat: 41.0082, lng: 28.9784, tzOffsetMinutes: 180 },
  { id: 'london', name: 'لندن', country: 'بريطانيا', lat: 51.5072, lng: -0.1276, tzOffsetMinutes: 0 },
  { id: 'paris', name: 'باريس', country: 'فرنسا', lat: 48.8566, lng: 2.3522, tzOffsetMinutes: 60 },
  { id: 'berlin', name: 'برلين', country: 'ألمانيا', lat: 52.52, lng: 13.405, tzOffsetMinutes: 60 },
  { id: 'stockholm', name: 'ستوكهولم', country: 'السويد', lat: 59.3293, lng: 18.0686, tzOffsetMinutes: 60 },
  { id: 'dearborn', name: 'ديربورن', country: 'أمريكا', lat: 42.3223, lng: -83.1763, tzOffsetMinutes: -300 },
  { id: 'toronto', name: 'تورونتو', country: 'كندا', lat: 43.6532, lng: -79.3832, tzOffsetMinutes: -300 },
  { id: 'sydney', name: 'سيدني', country: 'أستراليا', lat: -33.8688, lng: 151.2093, tzOffsetMinutes: 660 },
];

export interface AdhanTrack {
  id: string;
  name: string;
  reciter: string;
  description: string;
  kind: 'local' | 'synth' | 'stream' | 'custom';
  localUrl?: string;
  synthStyle?: 'najaf' | 'radawi' | 'karbala' | 'calm';
  streamUrl?: string;
}

export const BUILTIN_ADHAN_TRACKS: AdhanTrack[] = [
  {
    id: 'shia-adhan-halawaji',
    name: 'الأذان الشيعي الكامل — أباذر الحلواجي',
    reciter: 'الأساسي · تسجيل صوتي حقيقي (بدون نت)',
    description: 'الأذان الشيعي الأصيل بصوت القارئ أباذر الحلواجي مع الشهادة الثالثة «أشهد أن علياً ولي الله» و«حي على خير العمل»',
    kind: 'local',
    localUrl: '/audio/shia-adhan-halawaji.mp3',
  },
  {
    id: 'shia-adhan-moazenzadeh',
    name: 'الأذان الشيعي — رحيم مؤذن زاده أردبيلي',
    reciter: 'تسجيل صوتي حقيقي · مقام بيات (بدون نت)',
    description: 'الأذان الشيعي التاريخي الخاشع بصوت الأستاذ رحيم مؤذن زاده أردبيلي',
    kind: 'local',
    localUrl: '/audio/shia-adhan-moazenzadeh.mp3',
  },
  {
    id: 'calm-fajr',
    name: 'نغمة فجر هادئة (بدون صوت مؤذن)',
    reciter: 'رنين لطيف متصاعد للاستيقاظ الهادئ',
    description: 'نغمة إلكترونية ناعمة ومتدرجة الارتفاع لمن يفضل التنبيه الهادئ',
    kind: 'synth',
    synthStyle: 'calm',
  },
];

export interface PrayerLogEntry {
  confirmedAt: string; // ISO string
  inTimeWindow: boolean; // True if within 2h or school extension
  schoolExtended?: boolean;
  viaAlarm?: boolean;
}

export type DailyPrayerLog = Partial<Record<PrayerKey, PrayerLogEntry>>;

export interface CustomAudioMeta {
  id: string;
  name: string;
  size: number;
  type: string;
  addedAt: string;
}

export interface CustomImageMeta {
  id: string;
  name: string;
  size: number;
  type: string;
  addedAt: string;
}

export interface AppSettings {
  locationMode: 'auto' | 'manual';
  cityId: string;
  customLat: number;
  customLng: number;
  customCityName: string;
  customTzOffsetMinutes?: number;
  calculationMethod: CalculationMethod;
  combinePrayers: boolean;
  minuteOffsets: Record<PrayerKey, number>;
  hijriOffsetDays: number; // -2 to +2
  alarmsEnabled: boolean;
  prayerAlarms: Record<PrayerKey, boolean>;
  selectedAdhanId: string;
  alarmVolume: number; // 0 to 1
  keepAwake: boolean;
  schoolModeEnabled: boolean;
  schoolEndTime: string; // HH:mm, default "15:30"
  themeMode: ThemeMode; // auto (gradual with sunset), light, dark
  bgMode: BgMode; // nature (auto by prayer time), color (solid custom color), gallery (custom phone photo)
  customBgColor: string; // hex color when bgMode === 'color', empty string for theme default
  customTextColor: string; // hex color override, empty string for theme default (#000000 light / #f8fafc dark)
  useCustomBg: boolean;
  customBgMeta: CustomImageMeta | null;
  readerFontSize: number; // 18 to 32
  use24Hour: boolean;
  uiSoundsEnabled: boolean;
  customAudioMeta: CustomAudioMeta | null;
}

export interface AppDataState {
  settings: AppSettings;
  logs: Record<string, DailyPrayerLog>; // keyed by YYYY-MM-DD
  streak: {
    current: number;
    longest: number;
    lastEvaluatedDate: string;
  };
  tasbih: {
    phase: 0 | 1 | 2; // 0: Allahu Akbar (34), 1: Alhamdulillah (33), 2: Subhanallah (33)
    count: number;
    totalRounds: number;
    lifetimeClicks: number;
  };
  quranBookmarks: Array<{ surah: number; ayah: number; name: string; savedAt: string }>;
  lastAlarmTriggerKey: string; // e.g., "2026-12-29_fajr"
}

export const DEFAULT_SETTINGS: AppSettings = {
  locationMode: 'manual',
  cityId: 'najaf',
  customLat: 31.9963,
  customLng: 44.3148,
  customCityName: 'النجف الأشرف',
  calculationMethod: 'tehran',
  combinePrayers: false,
  minuteOffsets: {
    fajr: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0,
  },
  hijriOffsetDays: 0,
  alarmsEnabled: true,
  prayerAlarms: {
    fajr: true,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
  },
  selectedAdhanId: 'shia-adhan-halawaji',
  alarmVolume: 0.85,
  keepAwake: true,
  schoolModeEnabled: false,
  schoolEndTime: '15:30',
  themeMode: 'light',
  bgMode: 'nature',
  customBgColor: '#ffffff',
  customTextColor: '',
  useCustomBg: false,
  customBgMeta: null,
  readerFontSize: 23,
  use24Hour: false,
  uiSoundsEnabled: true,
  customAudioMeta: null,
};

export const DEFAULT_APP_STATE: AppDataState = {
  settings: DEFAULT_SETTINGS,
  logs: {},
  streak: {
    current: 0,
    longest: 0,
    lastEvaluatedDate: '',
  },
  tasbih: {
    phase: 0,
    count: 0,
    totalRounds: 0,
    lifetimeClicks: 0,
  },
  quranBookmarks: [],
  lastAlarmTriggerKey: '',
};
