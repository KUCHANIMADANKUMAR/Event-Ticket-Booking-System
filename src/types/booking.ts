export type UserRole = 'user' | 'admin';

export type EventCategory = 'Concert' | 'Conference' | 'Sports' | 'Theatre';

export type BookingStatus = 'confirmed' | 'cancelled';

export type ActivePage = 'events' | 'bookings' | 'profile' | 'admin';

export type AuthPageMode = 'register' | 'login';

export type CurrencyCode = 'INR';

export type LanguageCode = 'en' | 'hi' | 'es' | 'fr';

export type PaymentMethod = 'upi' | 'card' | 'netbanking';

export type UpiApp = 'gpay' | 'phonepe' | 'upi_id';

export type SeatTier = 'Lower' | 'Middle' | 'Upper';

export interface SeatNode {
  id: string;
  rowLabel: string;
  seatNumber: number;
  tier: SeatTier;
  price: number;
  isBooked: boolean;
}

export interface CreditCardOffer {
  code: string;
  bank: string;
  title: string;
  description: string;
  discountPercent?: number;
  flatDiscountInr?: number;
  maxDiscountInr: number;
  minTickets?: number;
  minSubtotalInr?: number;
  categories?: EventCategory[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  authProvider?: 'email' | 'google';
  needsPasswordSetup?: boolean;
  location?: string;
  createdAt: string;
}

export interface EventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  price: number; // Base price (Middle tier) in INR
  availableSeats: number;
  totalSeats: number;
  bookedSeatIds?: string[];
  imageUrl: string;
  description?: string;
}

export interface Booking {
  id: string;
  eventId: string;
  userId: string;
  eventCode: string;
  eventName: string;
  venue: string;
  category: EventCategory;
  eventDateTime: string;
  ticketCount: number;
  seatIds?: string[];
  seatSummary?: string;
  unitPrice: number;
  discountAmount: number;
  couponCode?: string;
  cardOfferCode?: string;
  cardOfferDiscount?: number;
  paymentMethod: PaymentMethod;
  paymentDetail: string;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt?: string;
}

export interface Coupon {
  code: string;
  description: string;
  discountPercent: number;
  minTickets: number;
  maxDiscountInr: number;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  message: string;
  data?: T;
}
