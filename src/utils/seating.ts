import { CreditCardOffer, EventCategory, EventItem, SeatNode, SeatTier } from '../types/booking';

export const TIER_CONFIG: Record<
  SeatTier,
  { label: string; subtitle: string; multiplier: number; prefix: string }
> = {
  Lower: {
    label: 'Lower Tier',
    subtitle: 'Front / Stage-side Gold',
    multiplier: 1.4,
    prefix: 'L',
  },
  Middle: {
    label: 'Middle Tier',
    subtitle: 'Center / Standard Silver',
    multiplier: 1.0,
    prefix: 'M',
  },
  Upper: {
    label: 'Upper Tier',
    subtitle: 'Balcony / Panoramic Classic',
    multiplier: 0.75,
    prefix: 'U',
  },
};

export const CREDIT_CARD_OFFERS: CreditCardOffer[] = [
  {
    code: 'HDFC10',
    bank: 'HDFC Bank',
    title: 'HDFC Bank Credit Cards',
    description: '10% instant off (up to ₹750) on orders above ₹1,500',
    discountPercent: 10,
    maxDiscountInr: 750,
    minSubtotalInr: 1500,
  },
  {
    code: 'ICICI300',
    bank: 'ICICI Bank',
    title: 'ICICI Coral & Sapphiro Cards',
    description: 'Flat ₹300 instant discount when booking 2 or more tickets',
    flatDiscountInr: 300,
    maxDiscountInr: 300,
    minTickets: 2,
  },
  {
    code: 'AXIS15',
    bank: 'Axis Bank',
    title: 'Axis Magnus & Ace Credit Cards',
    description: '12% off (up to ₹900) on Concert & Theatre bookings',
    discountPercent: 12,
    maxDiscountInr: 900,
    categories: ['Concert', 'Theatre'],
  },
  {
    code: 'SBI5',
    bank: 'SBI Card',
    title: 'SBI SimplyCLICK Credit Cards',
    description: '5% instant savings (up to ₹500) on all event categories',
    discountPercent: 5,
    maxDiscountInr: 500,
  },
];

export function getTierPrice(basePriceInr: number, tier: SeatTier): number {
  return Math.max(100, Math.round(basePriceInr * TIER_CONFIG[tier].multiplier));
}

export function buildAllSeatDefinitions(totalSeats: number, basePriceInr: number): SeatNode[] {
  const safeTotal = Math.max(1, Math.floor(totalSeats));
  const lowerCount = Math.max(1, Math.round(safeTotal * 0.25));
  const middleCount = Math.max(1, Math.round(safeTotal * 0.4));
  const upperCount = Math.max(0, safeTotal - lowerCount - middleCount);

  const tierCounts: { tier: SeatTier; count: number }[] = [
    { tier: 'Lower', count: lowerCount },
    { tier: 'Middle', count: middleCount },
    { tier: 'Upper', count: upperCount },
  ];

  const seatsPerRow = 10;
  const seats: SeatNode[] = [];

  for (const { tier, count } of tierCounts) {
    if (count <= 0) continue;
    const cfg = TIER_CONFIG[tier];
    const price = getTierPrice(basePriceInr, tier);
    for (let i = 0; i < count; i++) {
      const rowIdx = Math.floor(i / seatsPerRow) + 1;
      const seatNum = (i % seatsPerRow) + 1;
      const rowLabel = `${cfg.prefix}${rowIdx}`;
      const id = `${rowLabel}-${String(seatNum).padStart(2, '0')}`;
      seats.push({
        id,
        rowLabel,
        seatNumber: seatNum,
        tier,
        price,
        isBooked: false,
      });
    }
  }

  return seats;
}

export function buildInitialBookedSeatIds(
  totalSeats: number,
  availableSeats: number,
  basePriceInr: number
): string[] {
  const allSeats = buildAllSeatDefinitions(totalSeats, basePriceInr);
  const bookedTarget = Math.max(0, Math.min(allSeats.length, totalSeats - availableSeats));
  if (bookedTarget === 0) return [];

  // Deterministic pseudo-scattered selection across tiers so blueprint looks realistic
  const indices = allSeats.map((_, idx) => idx);
  indices.sort((a, b) => ((a * 37 + 13) % allSeats.length) - ((b * 37 + 13) % allSeats.length));

  return indices.slice(0, bookedTarget).map((idx) => allSeats[idx].id);
}

export function normalizeEventSeating(event: EventItem): EventItem {
  const allSeats = buildAllSeatDefinitions(event.totalSeats, event.price);
  const validIds = new Set(allSeats.map((s) => s.id));

  let booked = (event.bookedSeatIds || []).filter((id) => validIds.has(id));
  const targetBookedCount = Math.max(
    0,
    Math.min(allSeats.length, event.totalSeats - event.availableSeats)
  );

  if (!event.bookedSeatIds || booked.length !== targetBookedCount) {
    const initial = buildInitialBookedSeatIds(event.totalSeats, event.availableSeats, event.price);
    const merged = new Set(booked);
    for (const candidate of initial) {
      if (merged.size >= targetBookedCount) break;
      merged.add(candidate);
    }
    booked = Array.from(merged).slice(0, targetBookedCount);
  }

  return {
    ...event,
    bookedSeatIds: booked,
    availableSeats: Math.max(0, allSeats.length - booked.length),
  };
}

export function getEventSeats(event: EventItem): SeatNode[] {
  const normalized = normalizeEventSeating(event);
  const bookedSet = new Set(normalized.bookedSeatIds || []);
  return buildAllSeatDefinitions(normalized.totalSeats, normalized.price).map((s) => ({
    ...s,
    isBooked: bookedSet.has(s.id),
  }));
}

export function calculateCardOfferDiscount(
  offer: CreditCardOffer,
  params: { subtotalAfterCoupon: number; ticketCount: number; category: EventCategory }
): { eligible: boolean; discount: number; reason?: string } {
  if (offer.minTickets && params.ticketCount < offer.minTickets) {
    return {
      eligible: false,
      discount: 0,
      reason: `Requires at least ${offer.minTickets} tickets.`,
    };
  }
  if (offer.minSubtotalInr && params.subtotalAfterCoupon < offer.minSubtotalInr) {
    return {
      eligible: false,
      discount: 0,
      reason: `Minimum order value of ₹${offer.minSubtotalInr} required.`,
    };
  }
  if (offer.categories && !offer.categories.includes(params.category)) {
    return {
      eligible: false,
      discount: 0,
      reason: `Valid on ${offer.categories.join(' & ')} events only.`,
    };
  }

  let discount = 0;
  if (offer.flatDiscountInr) {
    discount = offer.flatDiscountInr;
  } else if (offer.discountPercent) {
    discount = Math.round((params.subtotalAfterCoupon * offer.discountPercent) / 100);
  }
  discount = Math.min(discount, offer.maxDiscountInr, params.subtotalAfterCoupon);

  return { eligible: true, discount };
}
