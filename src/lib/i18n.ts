export const locales = ['en', 'fr', 'ar'] as const;
export type Locale = (typeof locales)[number];
export const futureLocales = ['de', 'es', 'pt', 'zh', 'ja', 'hi', 'it'] as const;
export function localeFromPath(path: string): Locale {
  const part = path.split('/')[1];
  return part === 'fr' || part === 'ar' ? part : 'en';
}
export function localizedPath(path: string, locale: Locale) {
  const clean = path.replace(/^\/(fr|ar)(?=\/|$)/, '') || '/';
  return locale === 'en' ? clean : '/' + locale + (clean === '/' ? '' : clean);
}
const en = {
  company: 'Company',
  solutions: 'Solutions',
  industries: 'Industries',
  technologies: 'Technologies',
  research: 'Research',
  academy: 'Academy',
  ventures: 'Ventures',
  proposal: 'Request a Proposal',
  country: 'Country',
  currency: 'Currency',
  language: 'Language',
  apply: 'Apply Now',
  interest: 'Register Interest',
  researchEnquiry: 'Research enquiry',
  name: 'Full name',
  email: 'Email address',
  programme: 'Programme',
  experience: 'Experience level',
  mode: 'Study mode',
  cohort: 'Preferred cohort or time zone',
  plan: 'Payment preference',
  message: 'Anything else we should know?',
  consent:
    'I consent to the processing of this enquiry as explained in the privacy notice.',
  submit: 'Submit application',
  submitEnquiry: 'Send enquiry',
  unavailable:
    'Secure submission is not available yet. Nothing has been submitted. Please contact admissions by email.',
  pending:
    'Your enquiry is stored. Confirmation email is pending. Keep your reference.',
  sent: 'Your enquiry is stored and the confirmation email has been sent.',
  error:
    'We could not confirm storage. Please retry with the same form; no payment is due.',
  challenge: 'Complete the verification before submitting.',
  rateLimited: 'Too many attempts. Please wait 15 minutes before trying again.',
  review: 'Tuition and study preferences',
  estimate:
    'Select a country to update the displayed tuition currency. Your confirmed invoice states taxes, payment terms and the final charge.',
  fxUnavailable: 'Tuition quote unavailable',
  available: 'Available for applications · cohort confirmation required',
  upcoming: 'Upcoming · register interest',
  researchStatus: 'Research programme · enquiry',
  full: 'Full payment',
  custom: 'Request a custom schedule',
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  professional: 'Professional',
  remote: 'Live remote learning',
  corporate: 'Corporate cohort',
  privacy: 'Privacy notice',
  weeks: 'weeks',
  search: 'Search programmes',
};
type Dictionary = { [K in keyof typeof en]: string };
const fr: Dictionary = {
  company: 'Entreprise',
  solutions: 'Solutions',
  industries: 'Secteurs',
  technologies: 'Technologies',
  research: 'Recherche',
  academy: 'Académie',
  ventures: 'Initiatives',
  proposal: 'Demander une proposition',
  country: 'Pays',
  currency: 'Devise affichée',
  language: 'Langue',
  apply: 'Postuler',
  interest: 'Manifester son intérêt',
  researchEnquiry: 'Contacter la recherche',
  name: 'Nom complet',
  email: 'Adresse e-mail',
  programme: 'Programme',
  experience: 'Niveau d’expérience',
  mode: 'Modalité de formation',
  cohort: 'Session ou fuseau horaire souhaité',
  plan: 'Préférence de paiement',
  message: 'Informations complémentaires',
  consent:
    'Je consens au traitement de cette demande conformément à la notice de confidentialité.',
  submit: 'Envoyer la candidature',
  submitEnquiry: 'Envoyer la demande',
  unavailable:
    'Le dépôt sécurisé n’est pas encore disponible. Aucune demande n’a été envoyée. Contactez les admissions par e-mail.',
  pending:
    'Votre demande est enregistrée. Le courriel de confirmation est en attente. Conservez votre référence.',
  sent: 'Votre demande est enregistrée et le courriel de confirmation a été envoyé.',
  error:
    'Nous n’avons pas pu confirmer l’enregistrement. Réessayez avec le même formulaire ; aucun paiement n’est dû.',
  challenge: 'Effectuez la vérification avant de continuer.',
  rateLimited: 'Trop de tentatives. Veuillez patienter 15 minutes.',
  review: 'Frais et préférences de formation',
  estimate:
    'Le montant converti est indicatif. L’offre approuvée précise les taxes, les modalités de paiement et la devise de facturation finale.',
  fxUnavailable:
    'Demande de frais internationaux — conversion vérifiée indisponible.',
  available: 'Candidatures ouvertes · session à confirmer',
  upcoming: 'À venir · inscription d’intérêt',
  researchStatus: 'Programme de recherche · renseignements',
  full: 'Paiement intégral',
  custom: 'Demander un échéancier personnalisé',
  beginner: 'Débutant',
  intermediate: 'Intermédiaire',
  professional: 'Professionnel',
  remote: 'Formation à distance en direct',
  corporate: 'Groupe d’entreprise',
  privacy: 'Notice de confidentialité',
  weeks: 'semaines',
  search: 'Rechercher un programme',
};
const ar: Dictionary = {
  company: 'الشركة',
  solutions: 'الحلول',
  industries: 'القطاعات',
  technologies: 'التقنيات',
  research: 'البحث',
  academy: 'الأكاديمية',
  ventures: 'المشاريع',
  proposal: 'اطلب مقترحاً',
  country: 'البلد',
  currency: 'عملة العرض',
  language: 'اللغة',
  apply: 'قدّم الآن',
  interest: 'سجّل اهتمامك',
  researchEnquiry: 'استفسار بحثي',
  name: 'الاسم الكامل',
  email: 'البريد الإلكتروني',
  programme: 'البرنامج',
  experience: 'مستوى الخبرة',
  mode: 'نمط الدراسة',
  cohort: 'الدفعة أو المنطقة الزمنية المفضلة',
  plan: 'خيار الدفع',
  message: 'معلومات إضافية',
  consent: 'أوافق على معالجة هذا الاستفسار وفقاً لإشعار الخصوصية.',
  submit: 'إرسال الطلب',
  submitEnquiry: 'إرسال الاستفسار',
  unavailable:
    'الإرسال الآمن غير متاح حالياً. لم يتم إرسال أي طلب. يرجى التواصل مع القبول عبر البريد الإلكتروني.',
  pending: 'تم تخزين طلبك. رسالة التأكيد قيد الانتظار. احتفظ بالرقم المرجعي.',
  sent: 'تم تخزين طلبك وإرسال رسالة التأكيد.',
  error:
    'تعذّر تأكيد تخزين الطلب. أعد المحاولة باستخدام النموذج نفسه؛ لا يوجد مبلغ مستحق.',
  challenge: 'أكمل التحقق قبل الإرسال.',
  rateLimited: 'محاولات كثيرة. يرجى الانتظار 15 دقيقة.',
  review: 'الرسوم وتفضيلات الدراسة',
  estimate:
    'المبلغ المحوّل تقديري. يحدد العرض المعتمد الضرائب وشروط الدفع وعملة التحصيل النهائية.',
  fxUnavailable: 'استفسار عن الرسوم الدولية — التحويل الموثوق غير متاح حالياً.',
  available: 'متاح للتقديم · تأكيد الدفعة مطلوب',
  upcoming: 'قريباً · تسجيل اهتمام',
  researchStatus: 'برنامج بحثي · استفسار',
  full: 'دفع كامل',
  custom: 'طلب جدول دفع مخصص',
  beginner: 'مبتدئ',
  intermediate: 'متوسط',
  professional: 'محترف',
  remote: 'تعلم مباشر عن بُعد',
  corporate: 'دفعة مؤسسية',
  privacy: 'إشعار الخصوصية',
  weeks: 'أسابيع',
  search: 'ابحث عن برنامج',
};
export const dictionaries = { en, fr, ar };
export function t(locale: Locale) {
  return dictionaries[locale];
}
