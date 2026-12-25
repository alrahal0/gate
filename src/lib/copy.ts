export type Lang = "ar" | "en";

export const LANG_KEY = "gate-lang";

export function asLang(value: unknown): Lang {
  return value === "en" ? "en" : "ar";
}

const COPY = {
  pastePrompt: {
    ar: "الصق رابطاً من تيك توك أو إنستغرام أو فيسبوك أو يوتيوب أو إكس.",
    en: "Paste a link from TikTok, Instagram, Facebook, YouTube, or X.",
  },
  fetching: { ar: "نجلب الجودات المتاحة…", en: "Fetching available qualities…" },
  fetchFailed: { ar: "تعذّر جلب الرابط.", en: "Could not fetch that link." },
  foundClean: { ar: "وجدنا نسخة بدون علامة مائية.", en: "Found a version without a watermark." },
  pickQuality: { ar: "اختر الجودة ثم احفظ الملف.", en: "Pick a quality, then save the file." },
  noFile: { ar: "لا يوجد ملف للحفظ.", en: "There is no file to save." },
  preparingStay: { ar: "نجهّز الملف. لا تغلق الصفحة.", en: "Preparing the file. Keep this page open." },
  startSaveFailed: { ar: "تعذّر بدء الحفظ.", en: "Could not start the save." },
  pollFailed: { ar: "انقطع متابعة التجهيز.", en: "Lost track of the preparation." },
  prepareTimeout: {
    ar: "استغرق التجهيز وقتاً أطول من المتوقع. أعد المحاولة.",
    en: "Preparation took too long. Try again.",
  },
  clipboardFailed: { ar: "تعذّر قراءة الحافظة. الصق الرابط داخل الحقل.", en: "Could not read the clipboard. Paste the link into the field." },
  shareOpened: { ar: "تم فتح الحفظ.", en: "The save sheet is open." },
  saveStarted: { ar: "بدأ حفظ الملف.", en: "The download has started." },
  fileReadyShare: { ar: "الملف جاهز. اضغط حفظ في الصور.", en: "The file is ready. Tap Save to Photos." },
  saveFailed: { ar: "تعذّر الحفظ.", en: "Could not save." },
  preparing: { ar: "نجهّز الملف", en: "Preparing" },
  downloading: { ar: "نحمّل الملف", en: "Downloading" },
  downloadingPct: { ar: "تحميل {n}٪", en: "Downloading {n}%" },
  savePhotos: { ar: "حفظ في الصور", en: "Save to Photos" },
  savePhone: { ar: "حفظ في الهاتف", en: "Save to phone" },
  linkLabel: { ar: "رابط المقطع", en: "Video link" },
  paste: { ar: "لصق", en: "Paste" },
  fetchClip: { ar: "جلب المقطع", en: "Fetch" },
  recent: { ar: "آخر الروابط", en: "Recent links" },
  supportTitle: { ar: "ادعم العمل", en: "Support this work" },
  supportDetail: { ar: "دفع أو مساعدة عبر PayPal", en: "Payment or help via PayPal" },
  downloadFailed: { ar: "تعذّر تنزيل الملف.", en: "Could not download the file." },
  privateClip: {
    ar: "هذا المقطع خاص أو يحتاج تسجيل دخول، والتطبيق يحفظ الروابط العامة فقط.",
    en: "This clip is private or needs a login. Only public links can be saved.",
  },
  youtubePaused: {
    ar: "يوتيوب يوقف التحميل مؤقتاً من الخادم. جرّب بعد قليل أو اختر جودة أقل.",
    en: "YouTube is pausing downloads from the server. Try again shortly, or pick a lower quality.",
  },
  noDownloadable: {
    ar: "لم نجد نسخة قابلة للحفظ لهذا الرابط. تأكد أنه مقطع عام.",
    en: "No saveable version was found. Make sure the clip is public.",
  },
  rateNow: { ar: "طلبات كثيرة الآن. انتظر دقيقة ثم أعد المحاولة.", en: "Too many requests right now. Wait a minute and try again." },
  prepareFailed: { ar: "تعذّر تجهيز هذا الرابط. تأكد أنه عام ثم أعد المحاولة.", en: "Could not prepare this link. Make sure it is public, then try again." },
  tiktokReadFailed: { ar: "تعذّر قراءة هذا الرابط من تيك توك. الصق رابط مقطع عام.", en: "Could not read this TikTok link. Paste a public clip." },
  tiktokClip: { ar: "مقطع تيك توك", en: "TikTok clip" },
  hdNoMark: { ar: "عالية بدون علامة", en: "HD, no watermark" },
  withAudio: { ar: "مع الصوت", en: "With audio" },
  noWatermark: { ar: "بدون علامة مائية", en: "No watermark" },
  sourceQuality: { ar: "جودة المصدر", en: "Source quality" },
  photoN: { ar: "صورة {n}", en: "Photo {n}" },
  photo: { ar: "الصورة", en: "Photo" },
  audioOnly: { ar: "الصوت فقط", en: "Audio only" },
  audioFile: { ar: "الملف الصوتي", en: "Audio file" },
  audioBadge: { ar: "صوت", en: "Audio" },
  imageBadge: { ar: "صورة", en: "Photo" },
  noSavableClip: { ar: "هذا الرابط لا يحتوي مقطعاً قابلاً للحفظ.", en: "This link has no clip that can be saved." },
  xIncomplete: { ar: "رابط إكس غير مكتمل. الصق رابط المنشور نفسه.", en: "The X link is incomplete. Paste the post link itself." },
  postMissing: { ar: "المنشور غير موجود، أو خاص، أو محذوف.", en: "The post is missing, private, or deleted." },
  xPost: { ar: "منشور إكس", en: "Post on X" },
  originalFile: { ar: "ملف أصلي", en: "Original file" },
  noMarkShort: { ar: "بدون علامة", en: "No watermark" },
  originalQuality: { ar: "الجودة الأصلية", en: "Original quality" },
  noMediaPost: { ar: "هذا المنشور لا يحتوي فيديو أو صورة.", en: "This post has no video or photo." },
  video: { ar: "الفيديو", en: "Video" },
  videoWord: { ar: "فيديو", en: "Video" },
  audioM4a: { ar: "صوت M4A", en: "M4A audio" },
  audioMp3: { ar: "صوت MP3", en: "MP3 audio" },
  noEmbeddedAudio: { ar: "بدون صوت مدمج", en: "No embedded audio" },
  noQualities: { ar: "لا توجد جودة قابلة للحفظ لهذا الرابط.", en: "No saveable quality for this link." },
  tooMany: { ar: "طلبات كثيرة. انتظر دقيقة ثم أعد المحاولة.", en: "Too many requests. Wait a minute and try again." },
  tiktokFetchFailed: { ar: "تعذّر جلب مقطع تيك توك.", en: "Could not fetch the TikTok clip." },
  xFetchFailed: { ar: "تعذّر جلب منشور إكس.", en: "Could not fetch the post on X." },
  stageQueued: { ar: "في الانتظار", en: "Waiting" },
  stageDownloading: { ar: "يجري جلب الملف", en: "Fetching the file" },
  stageProcessing: { ar: "يجري تجهيز الملف", en: "Preparing the file" },
  stageCompleted: { ar: "الملف جاهز للحفظ", en: "Ready to save" },
  stageFailed: { ar: "تعذّر التجهيز", en: "Preparation failed" },
  stageCancelled: { ar: "أُلغي التجهيز", en: "Preparation cancelled" },
  stageWorking: { ar: "يجري التجهيز", en: "Preparing" },
  unexpectedPrepare: { ar: "استجابة غير متوقعة من خدمة التجهيز.", en: "Unexpected response from the preparation service." },
  unsupportedLink: { ar: "الرابط غير مدعوم.", en: "This link is not supported." },
  badQuality: { ar: "الجودة المطلوبة غير صالحة.", en: "That quality is not valid." },
  badJobId: { ar: "رقم التجهيز غير صالح.", en: "That preparation id is not valid." },
  jobExpired: { ar: "انتهت صلاحية هذا التجهيز. ابدأ من جديد.", en: "This preparation expired. Start again." },
  followFailed: { ar: "تعذّر متابعة التجهيز.", en: "Could not follow the preparation." },
  badRequest: { ar: "الطلب غير مفهوم.", en: "The request could not be read." },
  unexpected: { ar: "حدث خطأ غير متوقع.", en: "Something unexpected went wrong." },
  saveNotAllowed: { ar: "رابط الحفظ غير مسموح.", en: "That save link is not allowed." },
  saveUnreachable: { ar: "تعذّر الوصول إلى الملف.", en: "Could not reach the file." },
  saveRedirectBlocked: { ar: "وُجه الملف إلى عنوان غير مسموح.", en: "The file was redirected to a blocked address." },
  saveGone: { ar: "الملف لم يعد متاحاً. أعد جلب الرابط.", en: "The file is no longer available. Fetch the link again." },
  saveTooBig: {
    ar: "الملف كبير للحفظ عبر التطبيق. استخدم رابط الحفظ المباشر.",
    en: "The file is too large to save through the app. Use the direct save link.",
  },
  pageError: { ar: "تعذّر عرض الصفحة", en: "This page could not be shown" },
  pageErrorFallback: { ar: "حدث خطأ غير متوقع. أعد تحميل الصفحة.", en: "Something unexpected went wrong. Reload the page." },
  tiktok: { ar: "تيك توك", en: "TikTok" },
  instagram: { ar: "إنستغرام", en: "Instagram" },
  facebook: { ar: "فيسبوك", en: "Facebook" },
  youtube: { ar: "يوتيوب", en: "YouTube" },
  x: { ar: "إكس", en: "X" },
} as const;

export type CopyKey = keyof typeof COPY;

export function say(lang: Lang, key: CopyKey, vars?: Record<string, string | number>): string {
  let text: string = COPY[key][lang];
  if (!vars) return text;
  for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, String(value));
  return text;
}
