import React, { createContext, useContext, useEffect, useState } from 'react';
import { SEED_BOOKINGS, SEED_COUPONS, SEED_EVENTS, SEED_USERS } from '../data/seedData';
import {
  ActionResult,
  Booking,
  Coupon,
  CurrencyCode,
  EventCategory,
  EventItem,
  LanguageCode,
  PaymentMethod,
  User,
  UserRole,
} from '../types/booking';
import {
  buildInitialBookedSeatIds,
  calculateCardOfferDiscount,
  CREDIT_CARD_OFFERS,
  getEventSeats,
  normalizeEventSeating,
} from '../utils/seating';

const STORAGE_KEYS = {
  users: 'stagepass_v2_users',
  events: 'stagepass_v2_events',
  bookings: 'stagepass_v2_bookings',
  currentUserId: 'stagepass_v2_current_user_id',
  currency: 'stagepass_v2_currency',
  language: 'stagepass_v2_language',
};

const ADMIN_ACCESS_CODE = 'STAGEPASS-ADMIN';

export interface CreateEventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  price: number;
  availableSeats: number;
  description?: string;
  imageUrl?: string;
}

interface StoreContextValue {
  users: User[];
  currentUser: User | null;
  events: EventItem[];
  bookings: Booking[];
  coupons: Coupon[];
  currency: CurrencyCode;
  language: LanguageCode;
  setCurrency: (code: CurrencyCode) => void;
  setLanguage: (code: LanguageCode) => void;
  registerUser: (
    name: string,
    email: string,
    phone: string,
    password: string,
    confirmPassword: string,
    role?: UserRole,
    adminCode?: string
  ) => ActionResult<User>;
  loginUser: (
    email: string,
    password: string,
    expectedRole: UserRole
  ) => ActionResult<User>;
  startGoogleLogin: (expectedRole: UserRole) => ActionResult<User>;
  completeSocialAccountSetup: (
    userId: string,
    name: string,
    email: string,
    phone: string,
    password: string,
    confirmPassword: string
  ) => ActionResult<User>;
  updateUserProfile: (updates: {
    name: string;
    phone: string;
    location?: string;
  }) => ActionResult<User>;
  logoutUser: () => void;
  bookTickets: (params: {
    eventId: string;
    quantity?: number;
    seatIds?: string[];
    couponCode?: string;
    cardOfferCode?: string;
    paymentMethod: PaymentMethod;
    paymentDetail: string;
  }) => ActionResult<Booking>;
  cancelBooking: (bookingId: string) => ActionResult<Booking>;
  createEvent: (input: CreateEventInput) => ActionResult<EventItem>;
  updateEvent: (eventId: string, input: CreateEventInput) => ActionResult<EventItem>;
  deleteEvent: (eventId: string) => ActionResult;
  addSeats: (eventId: string, extraSeats: number) => ActionResult<EventItem>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const DEFAULT_CATEGORY_IMAGE: Record<EventCategory, string> = {
  Concert: '/src/assets/images/event_symphony_concert_1797092057525.jpg',
  Conference: '/src/assets/images/event_tech_conference_1797092057330.jpg',
  Sports: '/src/assets/images/event_championship_sports_1797092059172.jpg',
  Theatre: '/src/assets/images/event_theatre_premiere_1797092058696.jpg',
};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>(() => readJson(STORAGE_KEYS.users, SEED_USERS));
  const [events, setEvents] = useState<EventItem[]>(() =>
    readJson(STORAGE_KEYS.events, SEED_EVENTS).map(normalizeEventSeating)
  );
  const [bookings, setBookings] = useState<Booking[]>(() =>
    readJson(STORAGE_KEYS.bookings, SEED_BOOKINGS)
  );
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.currentUserId);
    } catch {
      return null;
    }
  });
  const [currency, setCurrencyState] = useState<CurrencyCode>('INR');
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.language) as LanguageCode | null;
      return saved || 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(bookings));
  }, [bookings]);

  useEffect(() => {
    if (currentUserId) {
      localStorage.setItem(STORAGE_KEYS.currentUserId, currentUserId);
    } else {
      localStorage.removeItem(STORAGE_KEYS.currentUserId);
    }
  }, [currentUserId]);

  const setCurrency = (_code: CurrencyCode) => {
    setCurrencyState('INR');
    localStorage.setItem(STORAGE_KEYS.currency, 'INR');
  };

  const setLanguage = (code: LanguageCode) => {
    setLanguageState(code);
    localStorage.setItem(STORAGE_KEYS.language, code);
  };

  const currentUser = users.find((u) => u.id === currentUserId) || null;

  const registerUser = (
    name: string,
    email: string,
    phone: string,
    password: string,
    confirmPassword: string,
    role: UserRole = 'user',
    adminCode = ''
  ): ActionResult<User> => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    if (!cleanName || !cleanEmail || !cleanPhone || !password) {
      return { ok: false, message: 'All registration fields are required.' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, message: 'Please enter a valid email address.' };
    }
    if (cleanPhone.replace(/\D/g, '').length < 7) {
      return { ok: false, message: 'Please enter a valid mobile or phone number.' };
    }
    if (role === 'admin' && adminCode.trim() !== ADMIN_ACCESS_CODE) {
      return {
        ok: false,
        message: 'Invalid Admin Access Code. Use STAGEPASS-ADMIN to create an admin account.',
      };
    }
    if (password.length < 6) {
      return { ok: false, message: 'Password must be at least 6 characters long.' };
    }
    if (password !== confirmPassword) {
      return { ok: false, message: 'Passwords do not match.' };
    }
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, message: 'An account with this email already exists.' };
    }

    const created: User = {
      id: `usr-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      password,
      role,
      authProvider: 'email',
      location: 'Mumbai, IN',
      createdAt: new Date().toISOString(),
    };

    setUsers((prev) => [...prev, created]);
    return {
      ok: true,
      message: `${role === 'admin' ? 'Admin' : 'User'} account created for ${cleanEmail}. Please sign in to continue.`,
      data: created,
    };
  };

  const loginUser = (
    email: string,
    password: string,
    expectedRole: UserRole
  ): ActionResult<User> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      return { ok: false, message: 'Email address and password are required.' };
    }

    const found = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!found || found.password !== password) {
      return { ok: false, message: 'Invalid email address or password.' };
    }
    if (found.role !== expectedRole) {
      return {
        ok: false,
        message:
          expectedRole === 'admin'
            ? 'This account is a regular User account. Please switch to User Login.'
            : 'This account is an Admin account. Please switch to Admin Login.',
      };
    }

    setCurrentUserId(found.id);
    return { ok: true, message: `Signed in as ${found.name}.`, data: found };
  };

  const startGoogleLogin = (expectedRole: UserRole): ActionResult<User> => {
    if (expectedRole === 'admin') {
      return {
        ok: false,
        message: 'Google Sign-In is available on User Login. Use Admin email and password.',
      };
    }

    const existingGoogleUser = users.find(
      (u) => u.authProvider === 'google' && u.role === 'user'
    );
    if (existingGoogleUser) {
      setCurrentUserId(existingGoogleUser.id);
      return {
        ok: true,
        message: existingGoogleUser.needsPasswordSetup
          ? 'Finish setting up your email and password to continue.'
          : `Signed in with Google as ${existingGoogleUser.name}.`,
        data: existingGoogleUser,
      };
    }

    const pendingUser: User = {
      id: `google-usr-${Date.now()}`,
      name: 'Google Guest User',
      email: '',
      phone: '',
      password: '',
      role: 'user',
      authProvider: 'google',
      needsPasswordSetup: true,
      location: 'Mumbai, IN',
      createdAt: new Date().toISOString(),
    };
    setUsers((prev) => [...prev, pendingUser]);
    setCurrentUserId(pendingUser.id);
    return {
      ok: true,
      message: 'Google connected. Set your email, mobile number, and password to finish.',
      data: pendingUser,
    };
  };

  const completeSocialAccountSetup = (
    userId: string,
    name: string,
    email: string,
    phone: string,
    password: string,
    confirmPassword: string
  ): ActionResult<User> => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    if (!cleanName || !cleanEmail || !cleanPhone || !password) {
      return { ok: false, message: 'Name, email, mobile number, and password are required.' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, message: 'Please enter a valid email address.' };
    }
    if (cleanPhone.replace(/\D/g, '').length < 7) {
      return { ok: false, message: 'Please enter a valid mobile number.' };
    }
    if (password.length < 6) {
      return { ok: false, message: 'Password must be at least 6 characters long.' };
    }
    if (password !== confirmPassword) {
      return { ok: false, message: 'Passwords do not match.' };
    }
    if (users.some((u) => u.id !== userId && u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, message: 'This email is already registered to another account.' };
    }

    let updatedUser: User | undefined;
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        updatedUser = {
          ...u,
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          password,
          needsPasswordSetup: false,
        };
        return updatedUser;
      })
    );

    return {
      ok: true,
      message: 'Account credentials saved.',
      data: updatedUser,
    };
  };

  const updateUserProfile = (updates: {
    name: string;
    phone: string;
    location?: string;
  }): ActionResult<User> => {
    if (!currentUser) {
      return { ok: false, message: 'You must be signed in to update your profile.' };
    }
    const cleanName = updates.name.trim();
    const cleanPhone = updates.phone.trim();
    if (!cleanName || cleanPhone.replace(/\D/g, '').length < 7) {
      return { ok: false, message: 'Valid name and mobile number are required.' };
    }

    let updated: User | undefined;
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== currentUser.id) return u;
        updated = {
          ...u,
          name: cleanName,
          phone: cleanPhone,
          location: updates.location?.trim() || u.location,
        };
        return updated;
      })
    );
    return { ok: true, message: 'Profile updated successfully.', data: updated };
  };

  const logoutUser = () => {
    setCurrentUserId(null);
  };

  const bookTickets: StoreContextValue['bookTickets'] = ({
    eventId,
    quantity: inputQty,
    seatIds,
    couponCode,
    cardOfferCode,
    paymentMethod,
    paymentDetail,
  }) => {
    if (!currentUser) {
      return { ok: false, message: 'Please sign in before booking tickets.' };
    }

    const rawEvent = events.find((ev) => ev.id === eventId);
    if (!rawEvent) {
      return { ok: false, message: 'Selected event could not be found.' };
    }
    const targetEvent = normalizeEventSeating(rawEvent);

    if (new Date(targetEvent.dateTime).getTime() <= Date.now()) {
      return { ok: false, message: 'Past events cannot be booked.' };
    }

    const seatNodes = getEventSeats(targetEvent);
    let chosenSeats = [] as typeof seatNodes;

    if (seatIds && seatIds.length > 0) {
      const uniqueSeatIds = Array.from(new Set(seatIds));
      for (const id of uniqueSeatIds) {
        const foundSeat = seatNodes.find((s) => s.id === id);
        if (!foundSeat) {
          return { ok: false, message: `Seat ${id} does not exist for this event.` };
        }
        if (foundSeat.isBooked) {
          return { ok: false, message: `Seat ${id} is already booked. Please choose another.` };
        }
        chosenSeats.push(foundSeat);
      }
    } else {
      const qty = inputQty ?? 1;
      if (!Number.isInteger(qty) || qty <= 0) {
        return { ok: false, message: 'Ticket quantity must be a positive whole number.' };
      }
      if (qty > targetEvent.availableSeats) {
        return {
          ok: false,
          message: `Only ${targetEvent.availableSeats} seats remain for this event.`,
        };
      }
      chosenSeats = seatNodes.filter((s) => !s.isBooked).slice(0, qty);
    }

    const quantity = chosenSeats.length;
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return { ok: false, message: 'Please select at least 1 available seat.' };
    }
    if (quantity > targetEvent.availableSeats) {
      return {
        ok: false,
        message: `Only ${targetEvent.availableSeats} seats remain for this event.`,
      };
    }

    const subtotal = chosenSeats.reduce((sum, s) => sum + s.price, 0);
    let discountAmount = 0;
    let appliedCode: string | undefined;

    if (couponCode && couponCode.trim()) {
      const normalized = couponCode.trim().toUpperCase();
      const matched = SEED_COUPONS.find((c) => c.code === normalized);
      if (!matched) {
        return { ok: false, message: `Coupon "${normalized}" is not valid.` };
      }
      if (quantity < matched.minTickets) {
        return {
          ok: false,
          message: `${matched.code} requires at least ${matched.minTickets} tickets.`,
        };
      }
      const rawDiscount = Math.round((subtotal * matched.discountPercent) / 100);
      discountAmount = Math.min(rawDiscount, matched.maxDiscountInr);
      appliedCode = matched.code;
    }

    const afterCoupon = Math.max(0, subtotal - discountAmount);
    let cardOfferDiscount = 0;
    let appliedCardOfferCode: string | undefined;

    if (paymentMethod === 'card' && cardOfferCode && cardOfferCode.trim()) {
      const offer = CREDIT_CARD_OFFERS.find(
        (o) => o.code === cardOfferCode.trim().toUpperCase()
      );
      if (!offer) {
        return { ok: false, message: 'Selected credit card offer is invalid.' };
      }
      const calc = calculateCardOfferDiscount(offer, {
        subtotalAfterCoupon: afterCoupon,
        ticketCount: quantity,
        category: targetEvent.category,
      });
      if (!calc.eligible) {
        return { ok: false, message: calc.reason || 'Credit card offer not eligible.' };
      }
      cardOfferDiscount = calc.discount;
      appliedCardOfferCode = offer.code;
    }

    const totalPrice = Math.max(0, afterCoupon - cardOfferDiscount);
    const bookedIds = chosenSeats.map((s) => s.id);
    const tierSummary = Array.from(new Set(chosenSeats.map((s) => s.tier))).join(', ');
    const seatSummary = `${tierSummary} Tier: ${bookedIds.join(', ')}`;

    const newBooking: Booking = {
      id: `bk-${Date.now()}`,
      eventId: targetEvent.id,
      userId: currentUser.id,
      eventCode: targetEvent.code,
      eventName: targetEvent.name,
      venue: targetEvent.venue,
      category: targetEvent.category,
      eventDateTime: targetEvent.dateTime,
      ticketCount: quantity,
      seatIds: bookedIds,
      seatSummary,
      unitPrice: Math.round(subtotal / quantity),
      discountAmount,
      couponCode: appliedCode,
      cardOfferCode: appliedCardOfferCode,
      cardOfferDiscount,
      paymentMethod,
      paymentDetail,
      totalPrice,
      status: 'confirmed',
      bookedAt: new Date().toISOString(),
    };

    const updatedBookedList = [...(targetEvent.bookedSeatIds || []), ...bookedIds];
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === targetEvent.id
          ? {
              ...ev,
              bookedSeatIds: updatedBookedList,
              availableSeats: Math.max(0, ev.totalSeats - updatedBookedList.length),
            }
          : ev
      )
    );
    setBookings((prev) => [newBooking, ...prev]);

    return {
      ok: true,
      message: `Confirmed ${quantity} ticket(s) for ${targetEvent.name}.`,
      data: newBooking,
    };
  };

  const cancelBooking = (bookingId: string): ActionResult<Booking> => {
    if (!currentUser) {
      return { ok: false, message: 'Please sign in to cancel a booking.' };
    }
    const target = bookings.find((b) => b.id === bookingId);
    if (!target) {
      return { ok: false, message: 'Booking record not found.' };
    }
    if (target.userId !== currentUser.id) {
      return { ok: false, message: 'Only the booking owner can cancel this booking.' };
    }
    if (target.status === 'cancelled') {
      return { ok: false, message: 'This booking has already been cancelled.' };
    }
    const linkedEvent = events.find((ev) => ev.id === target.eventId);
    const eventTime = linkedEvent ? linkedEvent.dateTime : target.eventDateTime;
    if (new Date(eventTime).getTime() <= Date.now()) {
      return {
        ok: false,
        message: 'Cancellation is allowed only before the event starts.',
      };
    }

    let cancelledBooking: Booking | undefined;
    setBookings((prev) =>
      prev.map((b) => {
        if (b.id !== bookingId) return b;
        cancelledBooking = {
          ...b,
          status: 'cancelled',
          cancelledAt: new Date().toISOString(),
        };
        return cancelledBooking;
      })
    );

    if (linkedEvent) {
      setEvents((prev) =>
        prev.map((ev) => {
          if (ev.id !== linkedEvent.id) return ev;
          const releaseSet = new Set(target.seatIds || []);
          const remainingBooked =
            releaseSet.size > 0
              ? (ev.bookedSeatIds || []).filter((id) => !releaseSet.has(id))
              : (ev.bookedSeatIds || []).slice(
                  0,
                  Math.max(0, (ev.bookedSeatIds || []).length - target.ticketCount)
                );
          return {
            ...ev,
            bookedSeatIds: remainingBooked,
            availableSeats: Math.min(ev.totalSeats, ev.totalSeats - remainingBooked.length),
          };
        })
      );
    }

    return {
      ok: true,
      message: `Booking cancelled and ${target.ticketCount} seat(s) returned to availability.`,
      data: cancelledBooking,
    };
  };

  const createEvent = (input: CreateEventInput): ActionResult<EventItem> => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, message: 'Administrator access is required to create events.' };
    }
    const code = input.code.trim().toUpperCase();
    const name = input.name.trim();
    const venue = input.venue.trim();
    if (!code || !name || !venue || !input.dateTime) {
      return { ok: false, message: 'All event fields are required.' };
    }
    if (events.some((ev) => ev.code.toUpperCase() === code)) {
      return { ok: false, message: `Event code "${code}" already exists.` };
    }
    if (!Number.isFinite(input.price) || input.price <= 0) {
      return { ok: false, message: 'Ticket price must be greater than zero.' };
    }
    if (!Number.isInteger(input.availableSeats) || input.availableSeats <= 0) {
      return { ok: false, message: 'Available seats must be a positive whole number.' };
    }

    const created: EventItem = {
      id: `evt-${Date.now()}`,
      code,
      name,
      venue,
      category: input.category,
      dateTime: input.dateTime,
      price: Math.round(input.price),
      availableSeats: input.availableSeats,
      totalSeats: input.availableSeats,
      bookedSeatIds: [],
      imageUrl: input.imageUrl || DEFAULT_CATEGORY_IMAGE[input.category],
      description: input.description?.trim() || 'Live curated venue experience.',
    };
    setEvents((prev) => [created, ...prev]);
    return { ok: true, message: `Event "${created.name}" created.`, data: created };
  };

  const updateEvent = (eventId: string, input: CreateEventInput): ActionResult<EventItem> => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, message: 'Administrator access is required to update events.' };
    }
    const existing = events.find((ev) => ev.id === eventId);
    if (!existing) {
      return { ok: false, message: 'Event not found.' };
    }
    const code = input.code.trim().toUpperCase();
    if (events.some((ev) => ev.id !== eventId && ev.code.toUpperCase() === code)) {
      return { ok: false, message: `Event code "${code}" belongs to another event.` };
    }
    if (!Number.isFinite(input.price) || input.price <= 0) {
      return { ok: false, message: 'Ticket price must be greater than zero.' };
    }
    if (!Number.isInteger(input.availableSeats) || input.availableSeats < 0) {
      return { ok: false, message: 'Available seats must be zero or a positive whole number.' };
    }

    let updated: EventItem | undefined;
    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.id !== eventId) return ev;
        const nextTotal = Math.max(ev.totalSeats, input.availableSeats);
        const nextPrice = Math.round(input.price);
        const nextBooked = buildInitialBookedSeatIds(nextTotal, input.availableSeats, nextPrice);
        updated = {
          ...ev,
          code,
          name: input.name.trim(),
          venue: input.venue.trim(),
          category: input.category,
          dateTime: input.dateTime,
          price: nextPrice,
          availableSeats: input.availableSeats,
          totalSeats: nextTotal,
          bookedSeatIds: nextBooked,
          description: input.description?.trim() || ev.description,
        };
        return updated;
      })
    );
    return { ok: true, message: 'Event details updated.', data: updated };
  };

  const deleteEvent = (eventId: string): ActionResult => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, message: 'Administrator access is required to delete events.' };
    }
    setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
    return { ok: true, message: 'Event deleted successfully.' };
  };

  const addSeats = (eventId: string, extraSeats: number): ActionResult<EventItem> => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, message: 'Administrator access is required to add seats.' };
    }
    if (!Number.isInteger(extraSeats) || extraSeats <= 0) {
      return { ok: false, message: 'Added seats must be a positive whole number.' };
    }
    let updated: EventItem | undefined;
    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.id !== eventId) return ev;
        const nextTotal = ev.totalSeats + extraSeats;
        const nextAvailable = ev.availableSeats + extraSeats;
        updated = normalizeEventSeating({
          ...ev,
          availableSeats: nextAvailable,
          totalSeats: nextTotal,
        });
        return updated;
      })
    );
    return { ok: true, message: `Added ${extraSeats} seat(s) to event inventory.`, data: updated };
  };

  return (
    <StoreContext.Provider
      value={{
        users,
        currentUser,
        events,
        bookings,
        coupons: SEED_COUPONS,
        currency,
        language,
        setCurrency,
        setLanguage,
        registerUser,
        loginUser,
        startGoogleLogin,
        completeSocialAccountSetup,
        updateUserProfile,
        logoutUser,
        bookTickets,
        cancelBooking,
        createEvent,
        updateEvent,
        deleteEvent,
        addSeats,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside a StoreProvider');
  }
  return ctx;
}
