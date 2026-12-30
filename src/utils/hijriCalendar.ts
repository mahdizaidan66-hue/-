export interface HijriDateParts {
  year: number;
  month: number;
  day: number;
  monthName: string;
  weekdayName: string;
  formatted: string;
}

export const HIJRI_MONTHS = [
  'محرم الحرام',
  'صفر الخير',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب الأصب',
  'شعبان المعظم',
  'رمضان المبارك',
  'شوال المكرم',
  'ذو القعدة الحرام',
  'ذو الحجة الحرام',
];

export type OccasionType = 'wiladah' | 'shahadah' | 'eid' | 'night' | 'sacred';

export interface ShiaOccasion {
  month: number;
  day: number;
  title: string;
  type: OccasionType;
  brief: string;
}

export const SHIA_OCCASIONS: ShiaOccasion[] = [
  { month: 1, day: 1, title: 'رأس السنة الهجرية', type: 'sacred', brief: 'بداية شهر محرم الحرام وأيام العزاء الحسيني' },
  { month: 1, day: 10, title: 'يوم عاشوراء — شهادة الإمام الحسين (ع)', type: 'shahadah', brief: 'استشهاد سيد الشهداء وأهل بيته وأصحابه في كربلاء' },
  { month: 1, day: 25, title: 'شهادة الإمام زين العابدين (ع)', type: 'shahadah', brief: 'ذكرى شهادة الإمام علي بن الحسين السجاد (ع)' },
  { month: 2, day: 7, title: 'ولادة الإمام موسى الكاظم (ع)', type: 'wiladah', brief: 'ذكرى ولادة باب الحوائج الإمام السابع (ع)' },
  { month: 2, day: 20, title: 'الأربعين الحسيني', type: 'shahadah', brief: 'ذكرى مرور أربعين يوماً على استشهاد الإمام الحسين (ع)' },
  { month: 2, day: 28, title: 'رحيل النبي الأكرم (ص) وشهادة الإمام الحسن (ع)', type: 'shahadah', brief: 'ذكرى رحيل خاتم الأنبياء واستشهاد سبطه المجتبى' },
  { month: 2, day: 29, title: 'شهادة الإمام الرضا (ع)', type: 'shahadah', brief: 'ذكرى استشهاد غريب طوس علي بن موسى الرضا (ع)' },
  { month: 3, day: 8, title: 'شهادة الإمام الحسن العسكري (ع)', type: 'shahadah', brief: 'ذكرى شهادة الإمام الحادي عشر (ع)' },
  { month: 3, day: 9, title: 'عيد الغدير الثاني (فرحة الزهراء)', type: 'eid', brief: 'يوم تنصيب الإمام المهدي (عج) وبداية إمامته' },
  { month: 3, day: 17, title: 'ولادة النبي محمد (ص) والإمام الصادق (ع)', type: 'wiladah', brief: 'أسبوع الوحدة الإسلامية وولادة الصادق المصدّق' },
  { month: 4, day: 8, title: 'ولادة الإمام الحسن العسكري (ع)', type: 'wiladah', brief: 'ذكرى مولد الإمام الحسن بن علي العسكري (ع)' },
  { month: 5, day: 5, title: 'ولادة السيدة زينب الكبرى (ع)', type: 'wiladah', brief: 'ذكرى مولد عقيلة بني هاشم بطلة كربلاء' },
  { month: 6, day: 3, title: 'شهادة السيدة فاطمة الزهراء (ع)', type: 'shahadah', brief: 'الرواية الثالثة لشهادة سيدة نساء العالمين' },
  { month: 6, day: 20, title: 'ولادة السيدة فاطمة الزهراء (ع)', type: 'wiladah', brief: 'ذكرى مولد الصديقة الطاهرة بنت رسول الله (ص)' },
  { month: 7, day: 1, title: 'ولادة الإمام محمد الباقر (ع)', type: 'wiladah', brief: 'ذكرى مولد باقر علوم الأولين والآخرين' },
  { month: 7, day: 3, title: 'شهادة الإمام علي الهادي (ع)', type: 'shahadah', brief: 'ذكرى استشهاد الإمام العاشر علي الهادي (ع)' },
  { month: 7, day: 10, title: 'ولادة الإمام محمد الجواد (ع)', type: 'wiladah', brief: 'ذكرى مولد الإمام التاسع باب المراد' },
  { month: 7, day: 13, title: 'ولادة أمير المؤمنين الإمام علي (ع)', type: 'wiladah', brief: 'الميلاد المبارك في جوف الكعبة المشرفة' },
  { month: 7, day: 15, title: 'وفاة السيدة زينب الكبرى (ع)', type: 'shahadah', brief: 'ذكرى رحيل أم المصائب زينب (ع)' },
  { month: 7, day: 25, title: 'شهادة الإمام موسى الكاظم (ع)', type: 'shahadah', brief: 'ذكرى استشهاد أسد بغداد موسى بن جعفر (ع)' },
  { month: 7, day: 27, title: 'عيد المبعث النبوي الشريف', type: 'eid', brief: 'ذكرى بعثة النبي الأكرم محمد (ص) بالرسالة' },
  { month: 8, day: 3, title: 'ولادة الإمام الحسين (ع)', type: 'wiladah', brief: 'ذكرى مولد أبي الأحرار سيد الشهداء (ع)' },
  { month: 8, day: 4, title: 'ولادة أبي الفضل العباس (ع)', type: 'wiladah', brief: 'ذكرى مولد قمر بني هاشم ساقي العطاشى' },
  { month: 8, day: 5, title: 'ولادة الإمام زين العابدين (ع)', type: 'wiladah', brief: 'ذكرى مولد سيد الساجدين علي بن الحسين (ع)' },
  { month: 8, day: 15, title: 'ولادة الإمام المهدي المنتظر (عج)', type: 'wiladah', brief: 'ليلة النصف من شعبان ومولد حجة الله المهدي' },
  { month: 9, day: 1, title: 'بداية شهر رمضان المبارك', type: 'sacred', brief: 'شهر الضيافة الإلهية والقرآن والمغفرة' },
  { month: 9, day: 15, title: 'ولادة الإمام الحسن المجتبى (ع)', type: 'wiladah', brief: 'ذكرى مولد كريم أهل البيت السبط الأكبر (ع)' },
  { month: 9, day: 19, title: 'ليلة القدر الأولى (ضربة الإمام علي ع)', type: 'night', brief: 'إحياء ليلة القدر وذكرى جرح أمير المؤمنين في المحراب' },
  { month: 9, day: 21, title: 'شهادة أمير المؤمنين (ع) وليلة القدر الثانية', type: 'shahadah', brief: 'استشهاد الإمام علي بن أبي طالب وإحياء الليلة المباركة' },
  { month: 9, day: 23, title: 'ليلة القدر الكبرى', type: 'night', brief: 'خير من ألف شهر — ليلة الإحياء والدعاء والغسل' },
  { month: 10, day: 1, title: 'عيد الفطر المبارك', type: 'eid', brief: 'يوم الجائزة والفرح بإتمام صيام شهر رمضان' },
  { month: 10, day: 25, title: 'شهادة الإمام جعفر الصادق (ع)', type: 'shahadah', brief: 'ذكرى استشهاد مؤسس المدرسة الجعفرية' },
  { month: 11, day: 11, title: 'ولادة الإمام علي الرضا (ع)', type: 'wiladah', brief: 'ذكرى مولد شمس الشموس ضامن الجنة (ع)' },
  { month: 11, day: 29, title: 'شهادة الإمام محمد الجواد (ع)', type: 'shahadah', brief: 'ذكرى استشهاد الإمام التقي الجواد (ع)' },
  { month: 12, day: 7, title: 'شهادة الإمام محمد الباقر (ع)', type: 'shahadah', brief: 'ذكرى استشهاد الإمام الخامس محمد بن علي (ع)' },
  { month: 12, day: 9, title: 'يوم عرفة المبارك', type: 'sacred', brief: 'يوم الدعاء وقراءة دعاء الإمام الحسين (ع)' },
  { month: 12, day: 10, title: 'عيد الأضحى المبارك', type: 'eid', brief: 'عيد التضحية والفداء والحج الأكبر' },
  { month: 12, day: 15, title: 'ولادة الإمام علي الهادي (ع)', type: 'wiladah', brief: 'ذكرى مولد الإمام العاشر علي الهادي (ع)' },
  { month: 12, day: 18, title: 'عيد الغدير الأغر', type: 'eid', brief: 'عيد الله الأكبر وذكرى إكمال الدين وتنصيب الإمام علي (ع)' },
  { month: 12, day: 24, title: 'يوم المباهلة والتصدق بالخاتم', type: 'sacred', brief: 'مباهلة النبي بأهل بيته (ع) ونزول آية الولاية' },
];

export const OCCASION_TYPE_LABELS: Record<OccasionType, string> = {
  wiladah: 'ولادة مباركة',
  shahadah: 'ذكرى شهادة',
  eid: 'عيد إسلامي',
  night: 'ليلة القدر',
  sacred: 'مناسبة مباركة',
};

export function getHijriParts(date: Date, offsetDays = 0): HijriDateParts {
  const adjusted = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offsetDays, 12, 0, 0);
  try {
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = formatter.formatToParts(adjusted);
    const day = parseInt(parts.find((p) => p.type === 'day')?.value || '1', 10);
    const month = parseInt(parts.find((p) => p.type === 'month')?.value || '1', 10);
    const year = parseInt(parts.find((p) => p.type === 'year')?.value || '1448', 10);
    const monthName = HIJRI_MONTHS[Math.max(0, Math.min(11, month - 1))];
    const weekdayName = new Intl.DateTimeFormat('ar', { weekday: 'long' }).format(date);
    return {
      year,
      month,
      day,
      monthName,
      weekdayName,
      formatted: `${day} ${monthName} ${year} هـ`,
    };
  } catch {
    const weekdayName = new Intl.DateTimeFormat('ar', { weekday: 'long' }).format(date);
    return {
      year: 1448,
      month: 7,
      day: 19,
      monthName: 'رجب الأصب',
      weekdayName,
      formatted: '19 رجب الأصب 1448 هـ',
    };
  }
}

export function getGregorianFormatted(date: Date): string {
  try {
    return new Intl.DateTimeFormat('ar-IQ', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toLocaleDateString('ar');
  }
}

export interface UpcomingOccasion extends ShiaOccasion {
  daysRemaining: number;
  gregorianDate: Date;
  hijriYear: number;
}

/**
 * Scans up to 360 days forward from today using the device's Islamic calendar formatter
 * to find exact upcoming Shia occasions and their countdown in days.
 */
export function getUpcomingOccasions(
  today: Date,
  offsetDays = 0,
  limit = 6
): UpcomingOccasion[] {
  const results: UpcomingOccasion[] = [];
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const seen = new Set<string>();

  for (let d = 0; d <= 360 && results.length < limit; d++) {
    const target = new Date(start.getFullYear(), start.getMonth(), start.getDate() + d);
    const parts = getHijriParts(target, offsetDays);
    const matches = SHIA_OCCASIONS.filter(
      (occ) => occ.month === parts.month && occ.day === parts.day
    );
    for (const m of matches) {
      const key = `${parts.year}-${m.month}-${m.day}-${m.title}`;
      if (seen.has(key)) continue;
      seen.add(key);
      results.push({
        ...m,
        daysRemaining: d,
        gregorianDate: target,
        hijriYear: parts.year,
      });
      if (results.length >= limit) break;
    }
  }

  return results;
}
