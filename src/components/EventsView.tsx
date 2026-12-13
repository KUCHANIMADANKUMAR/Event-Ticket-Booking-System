import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  SlidersHorizontal,
  Ticket,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { EventCategory, EventItem } from '../types/booking';
import { formatEventDate, formatMoney, t } from '../utils/i18n';
import { getTierPrice } from '../utils/seating';

interface EventsViewProps {
  onSelectEventForBooking: (event: EventItem) => void;
}

const CATEGORIES: ('All' | EventCategory)[] = [
  'All',
  'Concert',
  'Conference',
  'Sports',
  'Theatre',
];

type SortOption =
  | 'date-asc'
  | 'date-desc'
  | 'time-asc'
  | 'time-desc'
  | 'venue-asc'
  | 'venue-desc'
  | 'price-asc'
  | 'price-desc';

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'date-asc', label: 'Date (Soonest First)' },
  { value: 'date-desc', label: 'Date (Latest First)' },
  { value: 'time-asc', label: 'Time (Earliest Show)' },
  { value: 'time-desc', label: 'Time (Latest Show)' },
  { value: 'venue-asc', label: 'Venue (A to Z)' },
  { value: 'venue-desc', label: 'Venue (Z to A)' },
  { value: 'price-asc', label: 'Price (Low to High)' },
  { value: 'price-desc', label: 'Price (High to Low)' },
];

interface PriceRangeOption {
  id: string;
  label: string;
  min: number;
  max: number;
}

const PRICE_RANGES: PriceRangeOption[] = [
  { id: 'below-500', label: 'Below ₹500', min: 0, max: 499 },
  { id: '500-1000', label: '₹500 – ₹1,000', min: 500, max: 1000 },
  { id: '1000-2000', label: '₹1,000 – ₹2,000', min: 1000, max: 2000 },
  { id: '2000-3000', label: '₹2,000 – ₹3,000', min: 2000, max: 3000 },
  { id: '3000-4000', label: '₹3,000 – ₹4,000', min: 3000, max: 4000 },
  { id: '4000-5000', label: '₹4,000 – ₹5,000', min: 4000, max: 5000 },
  { id: 'above-5000', label: 'Above ₹5,000', min: 5001, max: Number.POSITIVE_INFINITY },
];

function toDateKey(isoString: string): string {
  const d = new Date(isoString);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateKeyLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function getMinutesOfDay(isoString: string): number {
  const d = new Date(isoString);
  return d.getHours() * 60 + d.getMinutes();
}

function EventArtwork({
  imageUrl,
  title,
  category,
}: {
  imageUrl: string;
  title: string;
  category: EventCategory;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !imageUrl) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-slate-100 via-slate-200 to-slate-100 flex flex-col items-center justify-center p-4 text-center">
        <Ticket className="w-8 h-8 text-slate-400 mb-2" />
        <span className="text-xs font-medium text-slate-500">{category}</span>
        <span className="text-sm font-semibold text-slate-700 line-clamp-1 mt-0.5">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={title}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
    />
  );
}

export function EventsView({ onSelectEventForBooking }: EventsViewProps) {
  const { events, currency, language } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | EventCategory>('All');
  const [sortBy, setSortBy] = useState<SortOption>('date-asc');
  const [sortMenuOpen, setSortMenuOpen] = useState(false);

  // Spotlight continuous rolling carousel state
  const [trackIndex, setTrackIndex] = useState(0);
  const [instantReset, setInstantReset] = useState(false);
  const [isSpotlightPaused, setIsSpotlightPaused] = useState(false);

  // Applied Filters
  const [appliedVenues, setAppliedVenues] = useState<string[]>([]);
  const [appliedPrices, setAppliedPrices] = useState<string[]>([]);
  const [appliedDates, setAppliedDates] = useState<string[]>([]);

  // Filters Popover Draft State
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeFilterTab, setActiveFilterTab] = useState<'venue' | 'price' | 'date'>('venue');
  const [draftVenues, setDraftVenues] = useState<string[]>([]);
  const [draftPrices, setDraftPrices] = useState<string[]>([]);
  const [draftDates, setDraftDates] = useState<string[]>([]);

  // Mini Calendar Month State inside Date Filter
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const controlsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (controlsRef.current && !controlsRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
        setSortMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const upcomingEvents = useMemo(() => {
    const now = Date.now();
    return events
      .filter((ev) => new Date(ev.dateTime).getTime() > now)
      .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());
  }, [events]);

  const spotlightSlides = useMemo(() => {
    if (upcomingEvents.length <= 1) return upcomingEvents;
    return [...upcomingEvents, upcomingEvents[0]];
  }, [upcomingEvents]);

  const spotlightIndex =
    upcomingEvents.length > 0 ? trackIndex % upcomingEvents.length : 0;

  useEffect(() => {
    if (upcomingEvents.length > 0 && trackIndex > upcomingEvents.length) {
      setInstantReset(true);
      setTrackIndex(0);
    }
  }, [trackIndex, upcomingEvents.length]);

  useEffect(() => {
    if (upcomingEvents.length <= 1 || isSpotlightPaused) return;
    const timer = window.setInterval(() => {
      setInstantReset(false);
      setTrackIndex((prev) =>
        prev >= upcomingEvents.length ? upcomingEvents.length : prev + 1
      );
    }, 1500);
    return () => window.clearInterval(timer);
  }, [upcomingEvents.length, isSpotlightPaused]);

  const venueOptions = useMemo(() => {
    return Array.from(new Set(upcomingEvents.map((ev) => ev.venue))).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [upcomingEvents]);

  const dateOptions = useMemo(() => {
    return Array.from(new Set(upcomingEvents.map((ev) => toDateKey(ev.dateTime)))).sort();
  }, [upcomingEvents]);

  const eventDateSet = useMemo(() => new Set(dateOptions), [dateOptions]);

  const openFiltersPopover = () => {
    setSortMenuOpen(false);
    if (!filterOpen) {
      setDraftVenues(appliedVenues);
      setDraftPrices(appliedPrices);
      setDraftDates(appliedDates);
      if (dateOptions.length > 0) {
        const [y, m] = dateOptions[0].split('-').map(Number);
        setCalendarMonth(new Date(y, (m || 1) - 1, 1));
      }
    }
    setFilterOpen((prev) => !prev);
  };

  const toggleDraftItem = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    value: string
  ) => {
    setList((prev) => (prev.includes(value) ? prev.filter((x) => x !== value) : [...prev, value]));
  };

  const handleApplyFilters = () => {
    setAppliedVenues(draftVenues);
    setAppliedPrices(draftPrices);
    setAppliedDates(draftDates);
    setFilterOpen(false);
  };

  const handleClearAllFilters = () => {
    setDraftVenues([]);
    setDraftPrices([]);
    setDraftDates([]);
    setAppliedVenues([]);
    setAppliedPrices([]);
    setAppliedDates([]);
    setFilterOpen(false);
  };

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return upcomingEvents
      .filter((ev) => selectedCategory === 'All' || ev.category === selectedCategory)
      .filter((ev) => appliedVenues.length === 0 || appliedVenues.includes(ev.venue))
      .filter((ev) => appliedDates.length === 0 || appliedDates.includes(toDateKey(ev.dateTime)))
      .filter((ev) => {
        if (appliedPrices.length === 0) return true;
        const eventTierPrices = [
          getTierPrice(ev.price, 'Upper'),
          ev.price,
          getTierPrice(ev.price, 'Lower'),
        ];
        return appliedPrices.some((priceId) => {
          const range = PRICE_RANGES.find((r) => r.id === priceId);
          if (!range) return false;
          return eventTierPrices.some((p) => p >= range.min && p <= range.max);
        });
      })
      .filter((ev) => {
        if (!q) return true;
        return (
          ev.name.toLowerCase().includes(q) ||
          ev.venue.toLowerCase().includes(q) ||
          ev.code.toLowerCase().includes(q) ||
          ev.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'date-asc') {
          return new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime();
        }
        if (sortBy === 'date-desc') {
          return new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime();
        }
        if (sortBy === 'time-asc') {
          return getMinutesOfDay(a.dateTime) - getMinutesOfDay(b.dateTime);
        }
        if (sortBy === 'time-desc') {
          return getMinutesOfDay(b.dateTime) - getMinutesOfDay(a.dateTime);
        }
        if (sortBy === 'venue-asc') {
          return a.venue.localeCompare(b.venue);
        }
        if (sortBy === 'venue-desc') {
          return b.venue.localeCompare(a.venue);
        }
        if (sortBy === 'price-asc') {
          return a.price - b.price;
        }
        return b.price - a.price;
      });
  }, [
    upcomingEvents,
    searchQuery,
    selectedCategory,
    appliedVenues,
    appliedPrices,
    appliedDates,
    sortBy,
  ]);

  const activeFilterCount = appliedVenues.length + appliedPrices.length + appliedDates.length;

  const moveSpotlight = (delta: number) => {
    if (upcomingEvents.length <= 1) return;
    if (delta > 0) {
      setInstantReset(false);
      setTrackIndex((prev) =>
        prev >= upcomingEvents.length ? upcomingEvents.length : prev + 1
      );
      return;
    }
    if (trackIndex <= 0) {
      setInstantReset(true);
      setTrackIndex(upcomingEvents.length);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setInstantReset(false);
          setTrackIndex(upcomingEvents.length - 1);
        });
      });
    } else {
      setInstantReset(false);
      setTrackIndex((prev) => prev - 1);
    }
  };

  // Calendar Grid Builder for Date Filter
  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { key: string; day: number; inMonth: boolean }[] = [];

    for (let i = 0; i < firstDay; i++) {
      cells.push({ key: `empty-${i}`, day: 0, inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(month + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      cells.push({ key: `${year}-${mStr}-${dStr}`, day: d, inMonth: true });
    }
    return cells;
  }, [calendarMonth]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Smooth Rolling Spotlight Event Carousel */}
      {upcomingEvents.length > 0 && (
        <section
          aria-label="Spotlight events showcase"
          onMouseEnter={() => setIsSpotlightPaused(true)}
          onMouseLeave={() => setIsSpotlightPaused(false)}
          className="relative bg-slate-950 text-white rounded-2xl overflow-hidden border border-slate-800"
        >
          <motion.div
            animate={{ x: `-${trackIndex * 100}%` }}
            transition={
              instantReset
                ? { duration: 0 }
                : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
            }
            onAnimationComplete={() => {
              if (
                upcomingEvents.length > 1 &&
                trackIndex >= upcomingEvents.length
              ) {
                setInstantReset(true);
                setTrackIndex(0);
              }
            }}
            className="flex w-full will-change-transform"
          >
            {spotlightSlides.map((ev, slideIdx) => {
              const displayIdx = slideIdx % upcomingEvents.length;
              return (
                <div
                  key={`${ev.id}-${slideIdx}`}
                  className="w-full shrink-0 relative min-h-[340px] sm:min-h-[380px] flex items-stretch"
                >
                  {/* Background Event Photo on Right with Dark Scrim */}
                  <div className="absolute inset-0">
                    <img
                      src={ev.imageUrl}
                      alt={ev.name}
                      loading="eager"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center opacity-60"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/90 to-slate-950/30" />
                  </div>

                  {/* Left Content */}
                  <div className="relative z-10 flex-1 p-7 sm:p-11 pr-20 flex flex-col justify-between max-w-2xl space-y-6">
                    <div className="space-y-3">
                      <p className="text-xs font-semibold tracking-wide text-blue-400 font-mono-tabular">
                        #{displayIdx + 1} Spotlight · {ev.category}
                      </p>

                      <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white font-display text-balance leading-[1.15]">
                        {ev.name}
                      </h1>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-300 font-mono-tabular">
                        <span>{formatEventDate(ev.dateTime, language)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ev.venue}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          From {formatMoney(getTierPrice(ev.price, 'Upper'), currency)}
                        </span>
                      </div>

                      {ev.description && (
                        <p className="text-sm sm:text-base text-slate-300 leading-relaxed line-clamp-3 pt-1">
                          {ev.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pb-4">
                      <button
                        type="button"
                        disabled={ev.availableSeats <= 0}
                        onClick={() => onSelectEventForBooking(ev)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-white hover:bg-slate-100 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Ticket className="w-4 h-4" />
                        <span>
                          {ev.availableSeats <= 0
                            ? t(language, 'soldOut')
                            : t(language, 'bookTickets')}
                        </span>
                      </button>

                      <a
                        href="#events-catalog"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl transition-colors whitespace-nowrap"
                      >
                        <span>{t(language, 'exploreEvents')}</span>
                        <ChevronRight className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </motion.div>

          {/* Overlay Counter & Stacked Previous / Next Arrows */}
          <div className="pointer-events-none absolute inset-y-0 right-0 z-20 flex flex-col justify-between items-end p-5 sm:p-7">
            <div className="text-xs font-mono-tabular text-slate-300 bg-slate-900/70 px-2.5 py-1 rounded-lg border border-white/10">
              {spotlightIndex + 1} / {upcomingEvents.length}
            </div>

            {upcomingEvents.length > 1 && (
              <div className="pointer-events-auto flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => moveSpotlight(1)}
                  aria-label="Next event"
                  className="w-10 h-10 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSpotlight(-1)}
                  aria-label="Previous event"
                  className="w-10 h-10 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>

          {/* Slide Indicators along Bottom */}
          {upcomingEvents.length > 1 && (
            <div className="absolute bottom-4 left-7 sm:left-11 z-20 flex items-center gap-1.5">
              {upcomingEvents.map((ev, idx) => (
                <button
                  key={ev.id}
                  type="button"
                  aria-label={`Show spotlight event ${idx + 1}: ${ev.name}`}
                  onClick={() => {
                    setInstantReset(false);
                    setTrackIndex(idx);
                  }}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === spotlightIndex
                      ? 'w-6 bg-white'
                      : 'w-2 bg-white/35 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Catalog Controls: Category Tabs, Search, Sort By, Filters + Applied Filter Chips */}
      <section id="events-catalog" className="space-y-6" ref={controlsRef}>
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Interactive Category Tabs */}
            <div
              role="tablist"
              aria-label="Filter events by category"
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto self-start"
            >
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCategory === category
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {category === 'All' ? t(language, 'allCategories') : category}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(language, 'searchPlaceholder')}
                aria-label="Search events"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          {/* Sort By + Filters + Applied Filter Chips (to the right of Filters) */}
          <div className="relative flex flex-wrap items-center gap-3">
            {/* Sort By Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setFilterOpen(false);
                  setSortMenuOpen((prev) => !prev);
                }}
                aria-expanded={sortMenuOpen}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-800 cursor-pointer whitespace-nowrap"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
                <span>
                  Sort By: {SORT_OPTIONS.find((o) => o.value === sortBy)?.label}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </button>

              {sortMenuOpen && (
                <div className="absolute left-0 mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-30">
                  {SORT_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        setSortBy(option.value);
                        setSortMenuOpen(false);
                      }}
                      className={`w-full px-3.5 py-2 text-xs text-left flex items-center justify-between hover:bg-slate-50 cursor-pointer ${
                        sortBy === option.value
                          ? 'font-semibold text-blue-700 bg-blue-50/50'
                          : 'text-slate-700'
                      }`}
                    >
                      <span>{option.label}</span>
                      {sortBy === option.value && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Filters Trigger Button */}
            <div className="relative">
              <button
                type="button"
                onClick={openFiltersPopover}
                aria-expanded={filterOpen}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                  activeFilterCount > 0 || filterOpen
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {/* Filters Popover (Venue | Price | Date with Checkboxes, Calendar, Apply, Clear all) */}
              {filterOpen && (
                <div className="absolute left-0 mt-2 w-[340px] sm:w-[440px] bg-white border border-slate-200 rounded-2xl shadow-xl z-40 overflow-hidden">
                  {/* 3 Filter Section Tabs */}
                  <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50">
                    {(
                      [
                        { id: 'venue', label: 'Venue', count: draftVenues.length },
                        { id: 'price', label: 'Price', count: draftPrices.length },
                        { id: 'date', label: 'Date', count: draftDates.length },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveFilterTab(tab.id)}
                        className={`py-3 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                          activeFilterTab === tab.id
                            ? 'border-blue-600 text-blue-700 bg-white'
                            : 'border-transparent text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.label}
                        {tab.count > 0 ? ` (${tab.count})` : ''}
                      </button>
                    ))}
                  </div>

                  <div className="p-4 max-h-80 overflow-y-auto space-y-3">
                    {/* VENUE CHECKBOXES */}
                    {activeFilterTab === 'venue' && (
                      <div className="space-y-2">
                        {venueOptions.map((venue) => {
                          const checked = draftVenues.includes(venue);
                          return (
                            <label
                              key={venue}
                              className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  toggleDraftItem(draftVenues, setDraftVenues, venue)
                                }
                                className="w-4 h-4 accent-blue-600 rounded"
                              />
                              <span className="text-xs font-medium text-slate-800">{venue}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}

                    {/* PRICE RANGE CHECKBOXES */}
                    {activeFilterTab === 'price' && (
                      <div className="space-y-1.5">
                        {PRICE_RANGES.map((range) => {
                          const checked = draftPrices.includes(range.id);
                          return (
                            <label
                              key={range.id}
                              className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  toggleDraftItem(draftPrices, setDraftPrices, range.id)
                                }
                                className="w-4 h-4 accent-blue-600 rounded"
                              />
                              <span className="text-xs font-medium text-slate-800 font-mono-tabular">
                                {range.label}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}

                    {/* DATE CALENDAR + DATE CHECKBOX LIST */}
                    {activeFilterTab === 'date' && (
                      <div className="space-y-4">
                        {/* Interactive Mini Calendar */}
                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                          <div className="flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() =>
                                setCalendarMonth(
                                  (prev) =>
                                    new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                                )
                              }
                              aria-label="Previous month"
                              className="p-1 rounded-lg hover:bg-slate-200 text-slate-700 cursor-pointer"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="text-xs font-bold text-slate-900">
                              {new Intl.DateTimeFormat('en-IN', {
                                month: 'long',
                                year: 'numeric',
                              }).format(calendarMonth)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setCalendarMonth(
                                  (prev) =>
                                    new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                                )
                              }
                              aria-label="Next month"
                              className="p-1 rounded-lg hover:bg-slate-200 text-slate-700 cursor-pointer"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-slate-500">
                            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                              <span key={d}>{d}</span>
                            ))}
                          </div>

                          <div className="grid grid-cols-7 gap-1 text-center">
                            {calendarDays.map((cell) => {
                              if (!cell.inMonth) {
                                return <span key={cell.key} className="h-7" />;
                              }
                              const isSelected = draftDates.includes(cell.key);
                              const hasEvent = eventDateSet.has(cell.key);
                              return (
                                <button
                                  key={cell.key}
                                  type="button"
                                  onClick={() =>
                                    toggleDraftItem(draftDates, setDraftDates, cell.key)
                                  }
                                  className={`h-7 rounded-lg text-xs font-mono-tabular transition-colors cursor-pointer relative ${
                                    isSelected
                                      ? 'bg-blue-600 text-white font-bold'
                                      : hasEvent
                                        ? 'bg-blue-50 text-blue-800 font-semibold hover:bg-blue-100'
                                        : 'text-slate-600 hover:bg-slate-200'
                                  }`}
                                >
                                  {cell.day}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Upcoming Event Date Checkboxes */}
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-semibold text-slate-500">
                            Upcoming Show Dates
                          </p>
                          {dateOptions.map((dateKey) => {
                            const checked = draftDates.includes(dateKey);
                            return (
                              <label
                                key={dateKey}
                                className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    toggleDraftItem(draftDates, setDraftDates, dateKey)
                                  }
                                  className="w-4 h-4 accent-blue-600 rounded"
                                />
                                <span className="text-xs font-medium text-slate-800 font-mono-tabular">
                                  {formatDateKeyLabel(dateKey)}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Popover Footer: Apply & Clear all */}
                  <div className="p-3.5 border-t border-slate-200 bg-slate-50 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={handleApplyFilters}
                      className="w-full py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                    >
                      Apply
                    </button>
                    <button
                      type="button"
                      onClick={handleClearAllFilters}
                      className="w-full py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Clear all
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Selected Filter Chips with (X) Remove Button shown to the RIGHT of Filters */}
            {activeFilterCount > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {appliedVenues.map((venue) => (
                  <button
                    key={`chip-v-${venue}`}
                    type="button"
                    onClick={() =>
                      setAppliedVenues((prev) => prev.filter((item) => item !== venue))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-full hover:bg-slate-50 cursor-pointer"
                  >
                    <span>{venue}</span>
                    <X className="w-3.5 h-3.5 text-slate-500" />
                  </button>
                ))}

                {appliedPrices.map((priceId) => {
                  const range = PRICE_RANGES.find((r) => r.id === priceId);
                  if (!range) return null;
                  return (
                    <button
                      key={`chip-p-${priceId}`}
                      type="button"
                      onClick={() =>
                        setAppliedPrices((prev) => prev.filter((item) => item !== priceId))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-full hover:bg-slate-50 cursor-pointer font-mono-tabular"
                    >
                      <span>{range.label}</span>
                      <X className="w-3.5 h-3.5 text-slate-500" />
                    </button>
                  );
                })}

                {appliedDates.map((dateKey) => (
                  <button
                    key={`chip-d-${dateKey}`}
                    type="button"
                    onClick={() =>
                      setAppliedDates((prev) => prev.filter((item) => item !== dateKey))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-full hover:bg-slate-50 cursor-pointer font-mono-tabular"
                  >
                    <span>{formatDateKeyLabel(dateKey)}</span>
                    <X className="w-3.5 h-3.5 text-slate-500" />
                  </button>
                ))}

                <button
                  type="button"
                  onClick={handleClearAllFilters}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 px-2 py-1 cursor-pointer"
                >
                  Clear all
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 3-Column Uniform Event Grid */}
        {filteredEvents.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
            <p className="text-base font-semibold text-slate-900">No matching upcoming events</p>
            <p className="text-sm text-slate-500">
              Try removing some applied filters or switching to another category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                handleClearAllFilters();
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((ev) => {
              const isSoldOut = ev.availableSeats <= 0;
              const startingPrice = getTierPrice(ev.price, 'Upper');

              return (
                <article
                  key={ev.id}
                  className="group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div>
                    <button
                      type="button"
                      disabled={isSoldOut}
                      onClick={() => onSelectEventForBooking(ev)}
                      aria-label={`Select seats and book tickets for ${ev.name}`}
                      className={`block w-full aspect-[4/3] bg-slate-100 overflow-hidden text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        isSoldOut ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'
                      }`}
                    >
                      <EventArtwork
                        imageUrl={ev.imageUrl}
                        title={ev.name}
                        category={ev.category}
                      />
                    </button>

                    <div className="p-5 space-y-3">
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                        <span>{ev.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{ev.code}</span>
                      </div>

                      <h2 className="text-lg font-bold text-slate-900 font-display leading-snug line-clamp-2">
                        <button
                          type="button"
                          disabled={isSoldOut}
                          onClick={() => onSelectEventForBooking(ev)}
                          className={`text-left hover:text-blue-600 transition-colors ${
                            isSoldOut ? 'cursor-not-allowed' : 'cursor-pointer'
                          }`}
                        >
                          {ev.name}
                        </button>
                      </h2>

                      <div className="space-y-1.5 text-xs text-slate-600">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="font-mono-tabular">
                            {formatEventDate(ev.dateTime, language)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{ev.venue}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-4 border-t border-slate-100 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-base font-bold text-slate-900 font-mono-tabular">
                        From {formatMoney(startingPrice, currency)}
                      </div>
                      <div
                        className={`text-xs font-mono-tabular ${
                          ev.availableSeats <= 10 && !isSoldOut
                            ? 'text-amber-700 font-medium'
                            : 'text-slate-500'
                        }`}
                      >
                        {isSoldOut
                          ? t(language, 'soldOut')
                          : `${ev.availableSeats} / ${ev.totalSeats} ${t(language, 'seatsLeft')}`}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isSoldOut}
                      onClick={() => onSelectEventForBooking(ev)}
                      className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isSoldOut
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      {isSoldOut ? t(language, 'soldOut') : t(language, 'bookTickets')}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
