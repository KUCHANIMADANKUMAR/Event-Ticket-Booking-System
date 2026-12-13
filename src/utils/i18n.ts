import { CurrencyCode, LanguageCode } from '../types/booking';

export interface CurrencyConfig {
  code: CurrencyCode;
  fullName: string;
  symbol: string;
  rateFromInr: number;
  locale: string;
  decimals: number;
}

export const CURRENCIES: CurrencyConfig[] = [
  {
    code: 'INR',
    fullName: 'Indian Rupee (INR ₹)',
    symbol: '₹',
    rateFromInr: 1,
    locale: 'en-IN',
    decimals: 0,
  },
];

export const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
];

export function formatMoney(amountInInr: number, currencyCode: CurrencyCode): string {
  const cfg = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  const converted = amountInInr * cfg.rateFromInr;
  try {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.code,
      minimumFractionDigits: cfg.decimals,
      maximumFractionDigits: cfg.decimals,
    }).format(converted);
  } catch {
    return `${cfg.symbol}${converted.toFixed(cfg.decimals)}`;
  }
}

export function formatEventDate(isoString: string, language: LanguageCode): string {
  const localeMap: Record<LanguageCode, string> = {
    en: 'en-IN',
    hi: 'hi-IN',
    es: 'es-ES',
    fr: 'fr-FR',
  };
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat(localeMap[language], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

const TRANSLATIONS: Record<LanguageCode, Record<string, string>> = {
  en: {
    navEvents: 'Events',
    navBookings: 'My Bookings',
    navAdmin: 'Admin',
    navProfile: 'Profile',
    heroTitle: 'Reserve live experiences with instant seat confirmation.',
    heroSubtitle:
      'Browse upcoming concerts, conferences, championship sports, and premier theatre productions with transparent pricing and instant digital passes.',
    exploreEvents: 'Explore Events',
    searchPlaceholder: 'Search by event name, code, or venue...',
    allCategories: 'All',
    bookTickets: 'Book Tickets',
    soldOut: 'Sold Out',
    seatsLeft: 'seats left',
    pastEvent: 'Past Event',
    myBookingsTitle: 'My Bookings',
    myBookingsSubtitle: 'Review your confirmed passes, promo savings, and cancellations.',
    cancelBooking: 'Cancel Booking',
    profileTitle: 'Account & Profile',
    signOut: 'Sign Out',
    back: 'Back',
    currencyLabel: 'Currency',
    languageLabel: 'Language',
  },
  hi: {
    navEvents: 'कार्यक्रम',
    navBookings: 'मेरी बुकिंग',
    navAdmin: 'एडमिन',
    navProfile: 'प्रोफ़ाइल',
    heroTitle: 'तत्काल सीट कन्फ़र्मेशन के साथ लाइव शो बुक करें।',
    heroSubtitle:
      'पारदर्शी मूल्य और तुरंत डिजिटल पास के साथ कॉन्सर्ट, कॉन्फ़्रेंस, खेल और थिएटर शो देखें।',
    exploreEvents: 'कार्यक्रम देखें',
    searchPlaceholder: 'नाम, कोड या स्थान से खोजें...',
    allCategories: 'सभी',
    bookTickets: 'टिकट बुक करें',
    soldOut: 'हाउसफुल',
    seatsLeft: 'सीटें शेष',
    pastEvent: 'बीता हुआ कार्यक्रम',
    myBookingsTitle: 'मेरी बुकिंग',
    myBookingsSubtitle: 'अपने कन्फ़र्म पास, कूपन बचत और रद्दीकरण देखें।',
    cancelBooking: 'बुकिंग रद्द करें',
    profileTitle: 'खाता और प्रोफ़ाइल',
    signOut: 'साइन आउट',
    back: 'वापस',
    currencyLabel: 'मुद्रा',
    languageLabel: 'भाषा',
  },
  es: {
    navEvents: 'Eventos',
    navBookings: 'Mis Reservas',
    navAdmin: 'Admin',
    navProfile: 'Perfil',
    heroTitle: 'Reserva experiencias en vivo con confirmación inmediata.',
    heroSubtitle:
      'Explora conciertos, conferencias, deportes y teatro con precios transparentes y pases digitales al instante.',
    exploreEvents: 'Explorar Eventos',
    searchPlaceholder: 'Buscar por nombre, código o recinto...',
    allCategories: 'Todos',
    bookTickets: 'Reservar Entradas',
    soldOut: 'Agotado',
    seatsLeft: 'asientos disponibles',
    pastEvent: 'Evento Pasado',
    myBookingsTitle: 'Mis Reservas',
    myBookingsSubtitle: 'Consulta tus entradas confirmadas, descuentos y cancelaciones.',
    cancelBooking: 'Cancelar Reserva',
    profileTitle: 'Cuenta y Perfil',
    signOut: 'Cerrar Sesión',
    back: 'Volver',
    currencyLabel: 'Moneda',
    languageLabel: 'Idioma',
  },
  fr: {
    navEvents: 'Événements',
    navBookings: 'Mes Billets',
    navAdmin: 'Admin',
    navProfile: 'Profil',
    heroTitle: 'Réservez des spectacles en direct avec confirmation immédiate.',
    heroSubtitle:
      'Découvrez concerts, conférences, sports et théâtre avec tarification transparente et billets numériques.',
    exploreEvents: 'Explorer',
    searchPlaceholder: 'Rechercher par nom, code ou lieu...',
    allCategories: 'Tous',
    bookTickets: 'Réserver',
    soldOut: 'Complet',
    seatsLeft: 'places restantes',
    pastEvent: 'Événement Passé',
    myBookingsTitle: 'Mes Billets',
    myBookingsSubtitle: 'Consultez vos billets confirmés, remises et annulations.',
    cancelBooking: 'Annuler le Billet',
    profileTitle: 'Compte et Profil',
    signOut: 'Déconnexion',
    back: 'Retour',
    currencyLabel: 'Devise',
    languageLabel: 'Langue',
  },
};

export function t(language: LanguageCode, key: string): string {
  return TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key;
}
