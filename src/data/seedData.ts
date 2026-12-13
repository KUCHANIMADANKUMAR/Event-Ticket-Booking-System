import { Booking, Coupon, EventItem, User } from '../types/booking';
import { buildInitialBookedSeatIds } from '../utils/seating';

export const HERO_IMAGE_URL = '/src/assets/images/hero_live_concert_1797092057502.jpg';

export const SEED_USERS: User[] = [
  {
    id: 'user-demo-1',
    name: 'Rohan Kulkarni',
    email: 'rohan@example.com',
    phone: '+91 98204 11223',
    password: 'Password@123',
    role: 'user',
    authProvider: 'email',
    location: 'Mumbai, IN',
    createdAt: '2026-01-15T10:00:00.000Z',
  },
  {
    id: 'admin-demo-1',
    name: 'Ananya Rao',
    email: 'admin@stagepass.io',
    phone: '+91 98111 44556',
    password: 'Password@123',
    role: 'admin',
    authProvider: 'email',
    location: 'Bengaluru, IN',
    createdAt: '2026-01-10T09:00:00.000Z',
  },
];

export const SEED_COUPONS: Coupon[] = [
  {
    code: 'STAGE10',
    description: '10% instant savings on any ticket booking',
    discountPercent: 10,
    minTickets: 1,
    maxDiscountInr: 1500,
  },
  {
    code: 'GROUP20',
    description: '20% off when booking 3 or more tickets together',
    discountPercent: 20,
    minTickets: 3,
    maxDiscountInr: 3500,
  },
  {
    code: 'WELCOME15',
    description: '15% off welcome offer on Concert and Theatre passes',
    discountPercent: 15,
    minTickets: 1,
    maxDiscountInr: 2000,
  },
];

function futureIso(daysFromNow: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export const SEED_EVENTS: EventItem[] = [
  {
    id: 'evt-1',
    code: 'CON-2026-01',
    name: 'Philharmonic Midnight Symphony',
    venue: 'NCPA Tata Theatre, Mumbai',
    category: 'Concert',
    dateTime: futureIso(6, 19, 30),
    price: 2499,
    availableSeats: 48,
    totalSeats: 120,
    bookedSeatIds: buildInitialBookedSeatIds(120, 48, 2499),
    imageUrl: '/src/assets/images/event_symphony_concert_1797092057525.jpg',
    description:
      'An acoustic evening of contemporary orchestral works and classical concertos in grand hall acoustics.',
  },
  {
    id: 'evt-2',
    code: 'CONF-2026-02',
    name: 'Systems & Architecture Summit',
    venue: 'BIEC Convention Hall, Bengaluru',
    category: 'Conference',
    dateTime: futureIso(12, 9, 30),
    price: 3999,
    availableSeats: 75,
    totalSeats: 200,
    bookedSeatIds: buildInitialBookedSeatIds(200, 75, 3999),
    imageUrl: '/src/assets/images/event_tech_conference_1797092057330.jpg',
    description:
      'Full-day engineering track covering distributed databases, API design, and resilient cloud architecture.',
  },
  {
    id: 'evt-3',
    code: 'SPT-2026-03',
    name: 'Premier League Championship Final',
    venue: 'Wankhede Floodlit Arena, Mumbai',
    category: 'Sports',
    dateTime: futureIso(18, 18, 0),
    price: 1850,
    availableSeats: 34,
    totalSeats: 150,
    bookedSeatIds: buildInitialBookedSeatIds(150, 34, 1850),
    imageUrl: '/src/assets/images/event_championship_sports_1797092059172.jpg',
    description:
      'High-stakes title decider under stadium floodlights with reserved lower-bowl seating.',
  },
  {
    id: 'evt-4',
    code: 'THT-2026-04',
    name: 'The Glass Conservatory Premiere',
    venue: 'Prithvi Royal Playhouse, Mumbai',
    category: 'Theatre',
    dateTime: futureIso(24, 20, 0),
    price: 1450,
    availableSeats: 22,
    totalSeats: 80,
    bookedSeatIds: buildInitialBookedSeatIds(80, 22, 1450),
    imageUrl: '/src/assets/images/event_theatre_premiere_1797092058696.jpg',
    description:
      'Opening-night dramatic stage production with live chamber accompaniment and intimate balcony views.',
  },
  {
    id: 'evt-5',
    code: 'CON-2026-05',
    name: 'Indigo Electric Live Tour',
    venue: 'JLN Amphitheatre, New Delhi',
    category: 'Concert',
    dateTime: futureIso(31, 20, 30),
    price: 3200,
    availableSeats: 6,
    totalSeats: 180,
    bookedSeatIds: buildInitialBookedSeatIds(180, 6, 3200),
    imageUrl: '/src/assets/images/hero_live_concert_1797092057502.jpg',
    description:
      'Arena headline performance with full stage lighting production and reserved acoustic seating.',
  },
  {
    id: 'evt-6',
    code: 'CONF-2026-06',
    name: 'Craftsmanship & Product Design Forum',
    venue: 'Hyderabad International Trade Hall',
    category: 'Conference',
    dateTime: futureIso(40, 10, 0),
    price: 2799,
    availableSeats: 90,
    totalSeats: 140,
    bookedSeatIds: buildInitialBookedSeatIds(140, 90, 2799),
    imageUrl: '/src/assets/images/event_tech_conference_1797092057330.jpg',
    description:
      'Interactive workshops with design directors, frontend architects, and product engineering leads.',
  },
];

export const SEED_BOOKINGS: Booking[] = [
  {
    id: 'bk-1001',
    eventId: 'evt-1',
    userId: 'user-demo-1',
    eventCode: 'CON-2026-01',
    eventName: 'Philharmonic Midnight Symphony',
    venue: 'NCPA Tata Theatre, Mumbai',
    category: 'Concert',
    eventDateTime: futureIso(6, 19, 30),
    ticketCount: 2,
    seatIds: ['M1-01', 'M1-02'],
    seatSummary: 'Middle Tier: M1-01, M1-02',
    unitPrice: 2499,
    discountAmount: 500,
    couponCode: 'STAGE10',
    paymentMethod: 'upi',
    paymentDetail: 'Google Pay (rohan@okaxis)',
    totalPrice: 4498,
    status: 'confirmed',
    bookedAt: '2026-02-01T11:30:00.000Z',
  },
];
