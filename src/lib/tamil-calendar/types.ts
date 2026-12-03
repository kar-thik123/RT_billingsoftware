export type TamilMonthMeta = {
  index: number;
  en: string;
  ta: string;
  aliases: readonly string[];
};

export const TAMIL_MONTHS: readonly TamilMonthMeta[] = [
  { index: 0, en: "Chithirai", ta: "சித்திரை", aliases: ["chithirai", "chittirai", "chitirai", "chithrai", "சித்திரை"] },
  { index: 1, en: "Vaikasi", ta: "வைகாசி", aliases: ["vaikasi", "vaikaasi", "vaikashi", "வைகாசி"] },
  { index: 2, en: "Aani", ta: "ஆனி", aliases: ["aani", "ani", "ஆனி"] },
  { index: 3, en: "Aadi", ta: "ஆடி", aliases: ["aadi", "adi", "ஆடி"] },
  { index: 4, en: "Aavani", ta: "ஆவணி", aliases: ["aavani", "avani", "ஆவணி"] },
  { index: 5, en: "Purattasi", ta: "புரட்டாசி", aliases: ["purattasi", "puratasi", "purattashi", "புரட்டாசி"] },
  { index: 6, en: "Aippasi", ta: "ஐப்பசி", aliases: ["aippasi", "aipassi", "ayppasi", "ஐப்பசி"] },
  { index: 7, en: "Karthigai", ta: "கார்த்திகை", aliases: ["karthigai", "karthikai", "kartigai", "கார்த்திகை"] },
  { index: 8, en: "Margazhi", ta: "மார்கழி", aliases: ["margazhi", "maargazhi", "margali", "margashi", "மார்கழி"] },
  { index: 9, en: "Thai", ta: "தை", aliases: ["thai", "tai", "தை"] },
  { index: 10, en: "Maasi", ta: "மாசி", aliases: ["maasi", "masi", "மாசி"] },
  { index: 11, en: "Panguni", ta: "பங்குனி", aliases: ["panguni", "pankuni", "பங்குனி"] },
] as const;

export const TAMIL_60_YEARS: ReadonlyArray<{ en: string; ta: string }> = [
  { en: "Prabhava", ta: "பிரபவ" },
  { en: "Vibhava", ta: "விபவ" },
  { en: "Sukla", ta: "சுக்ல" },
  { en: "Pramodhoodha", ta: "பிரமோதூத" },
  { en: "Prajothpatti", ta: "பிரஜோத்பத்தி" },
  { en: "Aangirasa", ta: "ஆங்கீரச" },
  { en: "Srimukha", ta: "ஸ்ரீமுக" },
  { en: "Bhava", ta: "பவ" },
  { en: "Yuva", ta: "யுவ" },
  { en: "Dhaatu", ta: "தாது" },
  { en: "Eeswara", ta: "ஈஸ்வர" },
  { en: "Bahudhanya", ta: "வெகுதான்ய" },
  { en: "Pramathi", ta: "பிரமாதி" },
  { en: "Vikrama", ta: "விக்ரம" },
  { en: "Vishu", ta: "விஷு" },
  { en: "Chitrabhanu", ta: "சித்ரபானு" },
  { en: "Swabhanu", ta: "சுபானு" },
  { en: "Thaarana", ta: "தாரண" },
  { en: "Paarthiba", ta: "பார்த்திப" },
  { en: "Vyaya", ta: "வியய" },
  { en: "Sarvajith", ta: "சர்வஜித்" },
  { en: "Sarvadhari", ta: "சர்வதாரி" },
  { en: "Virodhi", ta: "விரோதி" },
  { en: "Vikrithi", ta: "விக்ருதி" },
  { en: "Khara", ta: "கர" },
  { en: "Nandhana", ta: "நந்தன" },
  { en: "Vijaya", ta: "விஜய" },
  { en: "Jaya", ta: "ஜய" },
  { en: "Manmatha", ta: "மன்மத" },
  { en: "Dhunmukhi", ta: "துன்முகி" },
  { en: "Hevilambi", ta: "ஹேவிளம்பி" },
  { en: "Vilambi", ta: "விளம்பி" },
  { en: "Vikaari", ta: "விகாரி" },
  { en: "Saarvari", ta: "சார்வரி" },
  { en: "Plava", ta: "பிலவ" },
  { en: "Subhakrithu", ta: "சுபகிருது" },
  { en: "Sobhakrithu", ta: "சோபகிருது" },
  { en: "Krodhi", ta: "குரோதி" },
  { en: "Visuvaavasu", ta: "விசுவாவசு" },
  { en: "Parabhava", ta: "பராபவ" },
  { en: "Plavanga", ta: "பிலவங்க" },
  { en: "Keelaka", ta: "கீலக" },
  { en: "Saumya", ta: "சௌமிய" },
  { en: "Saadhaarana", ta: "சாதாரண" },
  { en: "Virodhikrithu", ta: "விரோதிகிருது" },
  { en: "Paridhaabi", ta: "பரிதாபி" },
  { en: "Pramaadhicha", ta: "பிரமாதீச" },
  { en: "Aananda", ta: "ஆனந்த" },
  { en: "Raakshasa", ta: "ராட்சச" },
  { en: "Nala", ta: "நள" },
  { en: "Pingala", ta: "பிங்கள" },
  { en: "Kaalayukthi", ta: "காளயுக்தி" },
  { en: "Siddharthi", ta: "சித்தார்த்தி" },
  { en: "Raudri", ta: "ரௌத்திரி" },
  { en: "Dhunmathi", ta: "துன்மதி" },
  { en: "Dundubhi", ta: "துந்துபி" },
  { en: "Rudhrodhgaari", ta: "ருத்ரோத்காரி" },
  { en: "Raktakshi", ta: "ரக்தாக்ஷி" },
  { en: "Krodhana", ta: "குரோதன" },
  { en: "Akshaya", ta: "அக்ஷய" },
];

export const TAMIL_WEEKDAYS: ReadonlyArray<{ index: number; en: string; ta: string; aliases: readonly string[] }> = [
  { index: 0, en: "Sunday", ta: "ஞாயிறு", aliases: ["sunday", "sun", "nyayiru", "nyayitru", "gnaayiru", "ஞாயிறு", "ஞாயிற்றுக்கிழமை"] },
  { index: 1, en: "Monday", ta: "திங்கள்", aliases: ["monday", "mon", "thingal", "tingal", "திங்கள்", "திங்கட்கிழமை"] },
  { index: 2, en: "Tuesday", ta: "செவ்வாய்", aliases: ["tuesday", "tue", "sevvai", "chevvai", "செவ்வாய்", "செவ்வாய்க்கிழமை"] },
  { index: 3, en: "Wednesday", ta: "புதன்", aliases: ["wednesday", "wed", "budhan", "pudhan", "புதன்", "புதன்கிழமை"] },
  { index: 4, en: "Thursday", ta: "வியாழன்", aliases: ["thursday", "thu", "vyazhan", "viyazhan", "வியாழன்", "வியாழக்கிழமை"] },
  { index: 5, en: "Friday", ta: "வெள்ளி", aliases: ["friday", "fri", "velli", "வெள்ளி", "வெள்ளிக்கிழமை"] },
  { index: 6, en: "Saturday", ta: "சனி", aliases: ["saturday", "sat", "sani", "shani", "சனி", "சனிக்கிழமை"] },
];

export type TamilDateInfo = {
  gregorianDate: string;
  solarYearStart: number;
  tamilYearIndex: number;
  tamilYearEn: string;
  tamilYearTa: string;
  monthIndex: number;
  monthEn: string;
  monthTa: string;
  day: number;
  monthLength: number;
  weekdayIndex: number;
  weekdayEn: string;
  weekdayTa: string;
  formattedEn: string;
  formattedTa: string;
  isBoundaryNear: boolean;
};

export type DualCalendarResolution = {
  canonicalGregorianDate: string | null;
  tamilDate: TamilDateInfo | null;
  dateInputMode: "gregorian" | "tamil" | "both";
  calendarConvention: "thirukanitha";
  warnings: string[];
  clarificationsNeeded: string[];
  hasConflict: boolean;
  yearAssumed: boolean;
};
