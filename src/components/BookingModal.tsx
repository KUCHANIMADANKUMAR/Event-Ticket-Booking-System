import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgePercent,
  Building2,
  CheckCircle2,
  CreditCard,
  Smartphone,
  Tag,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Booking, EventItem, PaymentMethod, SeatTier, UpiApp } from '../types/booking';
import { formatEventDate, formatMoney } from '../utils/i18n';
import {
  calculateCardOfferDiscount,
  CREDIT_CARD_OFFERS,
  getEventSeats,
  getTierPrice,
  TIER_CONFIG,
} from '../utils/seating';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onViewBookings: () => void;
}

const TIERS: SeatTier[] = ['Lower', 'Middle', 'Upper'];

export function BookingModal({ event, onClose, onViewBookings }: BookingModalProps) {
  const { events, coupons, currency, language, bookTickets } = useStore();

  const liveEvent = events.find((e) => e.id === event.id) || event;
  const allSeats = useMemo(() => getEventSeats(liveEvent), [liveEvent]);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [tierFilter, setTierFilter] = useState<'All' | SeatTier>('All');
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | undefined>(undefined);
  const [couponMessage, setCouponMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [upiApp, setUpiApp] = useState<UpiApp>('upi_id');
  const [upiId, setUpiId] = useState('');
  const [upiVerified, setUpiVerified] = useState(false);

  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [appliedCardOfferCode, setAppliedCardOfferCode] = useState<string | undefined>(undefined);

  const [selectedBank, setSelectedBank] = useState('HDFC Bank');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const selectedSeatObjects = useMemo(
    () => allSeats.filter((s) => selectedSeatIds.includes(s.id) && !s.isBooked),
    [allSeats, selectedSeatIds]
  );

  const quantity = selectedSeatObjects.length;
  const subtotal = selectedSeatObjects.reduce((sum, s) => sum + s.price, 0);
  const bookedSeatsCount = allSeats.filter((s) => s.isBooked).length;
  const availableSeatsCount = allSeats.length - bookedSeatsCount;

  const activeCoupon = appliedCouponCode
    ? coupons.find((c) => c.code === appliedCouponCode)
    : undefined;
  const couponDiscount = activeCoupon
    ? Math.min(
        Math.round((subtotal * activeCoupon.discountPercent) / 100),
        activeCoupon.maxDiscountInr
      )
    : 0;
  const afterCoupon = Math.max(0, subtotal - couponDiscount);

  const activeCardOffer =
    paymentMethod === 'card' && appliedCardOfferCode
      ? CREDIT_CARD_OFFERS.find((o) => o.code === appliedCardOfferCode)
      : undefined;
  const cardOfferEval = activeCardOffer
    ? calculateCardOfferDiscount(activeCardOffer, {
        subtotalAfterCoupon: afterCoupon,
        ticketCount: quantity,
        category: liveEvent.category,
      })
    : { eligible: false, discount: 0 };
  const cardOfferDiscount = cardOfferEval.eligible ? cardOfferEval.discount : 0;

  const totalPayable = Math.max(0, afterCoupon - cardOfferDiscount);

  const handleBackAction = () => {
    setErrorMsg(null);
    if (step === 2) {
      setStep(1);
      return;
    }
    onClose();
  };

  const toggleSeat = (seatId: string, isBooked: boolean) => {
    if (isBooked) return;
    setErrorMsg(null);
    setSelectedSeatIds((prev) => {
      const next = prev.includes(seatId)
        ? prev.filter((id) => id !== seatId)
        : [...prev, seatId];
      if (activeCoupon && next.length < activeCoupon.minTickets) {
        setAppliedCouponCode(undefined);
        setCouponMessage({
          type: 'error',
          text: `${activeCoupon.code} removed (requires ${activeCoupon.minTickets}+ tickets).`,
        });
      }
      return next;
    });
  };

  const applyCoupon = (codeToApply: string) => {
    const clean = codeToApply.trim().toUpperCase();
    setCouponMessage(null);
    if (!clean) {
      setAppliedCouponCode(undefined);
      return;
    }
    const found = coupons.find((c) => c.code === clean);
    if (!found) {
      setAppliedCouponCode(undefined);
      setCouponMessage({ type: 'error', text: `Promo code "${clean}" was not recognized.` });
      return;
    }
    if (quantity < found.minTickets) {
      setAppliedCouponCode(undefined);
      setCouponMessage({
        type: 'error',
        text: `${found.code} requires at least ${found.minTickets} selected seat(s).`,
      });
      return;
    }
    setCouponInput(found.code);
    setAppliedCouponCode(found.code);
    setCouponMessage({
      type: 'success',
      text: `${found.code} applied (${found.discountPercent}% off).`,
    });
  };

  const handleVerifyUpi = () => {
    setErrorMsg(null);
    if (!upiId.includes('@') || upiId.trim().length < 5) {
      setUpiVerified(false);
      setErrorMsg('Enter a valid UPI ID such as name@okaxis or name@ybl.');
      return;
    }
    setUpiVerified(true);
  };

  const handleConfirmPayment = () => {
    setErrorMsg(null);
    let paymentDetail = '';

    if (paymentMethod === 'upi') {
      if (upiApp === 'gpay') {
        paymentDetail = 'Google Pay UPI';
      } else if (upiApp === 'phonepe') {
        paymentDetail = 'PhonePe UPI';
      } else {
        if (!upiVerified) {
          setErrorMsg('Please verify your UPI ID before confirming payment.');
          return;
        }
        paymentDetail = `UPI ID (${upiId.trim()})`;
      }
    } else if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\s+/g, '');
      if (digits.length < 12 || !cardExpiry.trim() || cardCvv.trim().length < 3) {
        setErrorMsg('Enter valid card number, expiry date, and CVV.');
        return;
      }
      paymentDetail = `Card ending in ${digits.slice(-4)}`;
    } else {
      paymentDetail = `Net Banking (${selectedBank})`;
    }

    const res = bookTickets({
      eventId: liveEvent.id,
      seatIds: selectedSeatObjects.map((s) => s.id),
      couponCode: appliedCouponCode,
      cardOfferCode: cardOfferEval.eligible ? appliedCardOfferCode : undefined,
      paymentMethod,
      paymentDetail,
    });

    if (!res.ok || !res.data) {
      setErrorMsg(res.message);
      return;
    }
    setConfirmedBooking(res.data);
    setStep(3);
  };

  const visibleTiers = tierFilter === 'All' ? TIERS : [tierFilter];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Ticket booking checkout"
    >
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header with Back (<-) button on every step */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleBackAction}
              aria-label="Go back"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 -ml-2 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <div className="h-4 w-px bg-slate-200" />
            <span className="text-xs font-semibold text-slate-500">
              {step === 1
                ? 'Step 1 of 3 · Seat Blueprint & Coupons'
                : step === 2
                  ? 'Step 2 of 3 · Payment & Card Offers'
                  : 'Step 3 of 3 · Booking Confirmed'}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Event Summary */}
          <div className="pb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500 font-medium">
                {liveEvent.category} ·{' '}
                <span className="font-mono-tabular">{liveEvent.code}</span>
              </p>
              <h2 className="text-xl font-bold text-slate-900 font-display mt-0.5">
                {liveEvent.name}
              </h2>
              <p className="text-xs text-slate-600 mt-1 font-mono-tabular">
                {formatEventDate(liveEvent.dateTime, language)} · {liveEvent.venue}
              </p>
            </div>
            <div className="text-left sm:text-right font-mono-tabular">
              <div className="text-sm font-bold text-slate-900">
                {availableSeatsCount} Available / {allSeats.length} Total Seats
              </div>
              <div className="text-xs text-slate-500">{bookedSeatsCount} already booked</div>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-xl border border-red-200 bg-red-50 text-sm font-medium text-red-800"
            >
              {errorMsg}
            </div>
          )}

          {/* STEP 1: Interactive 3-Tier Seat Blueprint + Coupons */}
          {step === 1 && (
            <div className="space-y-6">
              {/* Tier Filter Tabs */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Filter Seating Tier
                  </span>
                  <div className="flex items-center gap-4 text-xs font-medium">
                    <span className="inline-flex items-center gap-1.5 text-emerald-800">
                      <span className="w-3.5 h-3.5 rounded bg-emerald-100 border border-emerald-500 inline-block" />
                      Available ({availableSeatsCount})
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-red-700">
                      <span className="w-3.5 h-3.5 rounded bg-red-100 border border-red-400 inline-block" />
                      Booked ({bookedSeatsCount})
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-blue-700">
                      <span className="w-3.5 h-3.5 rounded bg-blue-600 border border-blue-700 inline-block" />
                      Selected ({quantity})
                    </span>
                  </div>
                </div>

                <div
                  role="tablist"
                  aria-label="Filter seats by tier"
                  className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1 bg-slate-100 rounded-xl"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tierFilter === 'All'}
                    onClick={() => setTierFilter('All')}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      tierFilter === 'All'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All Tiers
                  </button>
                  {TIERS.map((tier) => {
                    const price = getTierPrice(liveEvent.price, tier);
                    return (
                      <button
                        key={tier}
                        type="button"
                        role="tab"
                        aria-selected={tierFilter === tier}
                        onClick={() => setTierFilter(tier)}
                        className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                          tierFilter === tier
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tier} · {formatMoney(price, currency)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Venue Blueprint */}
              <div className="border border-slate-200 rounded-2xl p-4 sm:p-5 bg-slate-50/70 space-y-5">
                {/* Stage / Front Indicator */}
                <div className="mx-auto max-w-md py-1.5 px-4 bg-slate-900 text-white text-center text-[11px] font-semibold tracking-widest uppercase rounded-lg">
                  Stage / Arena Front View
                </div>

                <div className="space-y-5 max-h-[290px] overflow-y-auto pr-1">
                  {visibleTiers.map((tier) => {
                    const tierSeats = allSeats.filter((s) => s.tier === tier);
                    if (tierSeats.length === 0) return null;
                    const tierAvail = tierSeats.filter((s) => !s.isBooked).length;
                    const tierCfg = TIER_CONFIG[tier];
                    const tierPrice = getTierPrice(liveEvent.price, tier);

                    // Group by rowLabel
                    const rowsMap = new Map<string, typeof tierSeats>();
                    for (const seat of tierSeats) {
                      const existing = rowsMap.get(seat.rowLabel) || [];
                      existing.push(seat);
                      rowsMap.set(seat.rowLabel, existing);
                    }

                    return (
                      <div key={tier} className="space-y-2.5">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                          <div>
                            <span className="text-xs font-bold text-slate-900">
                              {tierCfg.label}
                            </span>
                            <span className="text-xs text-slate-500 ml-2">{tierCfg.subtitle}</span>
                          </div>
                          <div className="text-xs font-mono-tabular font-semibold text-slate-700">
                            {formatMoney(tierPrice, currency)} · {tierAvail} open
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          {Array.from(rowsMap.entries()).map(([rowLabel, rowSeats]) => (
                            <div key={rowLabel} className="flex items-center gap-2">
                              <span className="w-7 text-[11px] font-mono-tabular font-semibold text-slate-500 shrink-0">
                                {rowLabel}
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {rowSeats.map((seat) => {
                                  const isSelected = selectedSeatIds.includes(seat.id);
                                  return (
                                    <button
                                      key={seat.id}
                                      type="button"
                                      disabled={seat.isBooked}
                                      onClick={() => toggleSeat(seat.id, seat.isBooked)}
                                      title={`${seat.id} (${seat.tier} · ${formatMoney(
                                        seat.price,
                                        currency
                                      )}) — ${
                                        seat.isBooked
                                          ? 'Booked'
                                          : isSelected
                                            ? 'Selected'
                                            : 'Available'
                                      }`}
                                      aria-label={`Seat ${seat.id}, ${seat.tier} tier, ${
                                        seat.isBooked
                                          ? 'Booked'
                                          : isSelected
                                            ? 'Selected'
                                            : 'Available'
                                      }`}
                                      className={`w-8 h-7 text-[10px] font-mono-tabular font-semibold rounded border transition-colors ${
                                        seat.isBooked
                                          ? 'bg-red-100 border-red-400 text-red-700 cursor-not-allowed'
                                          : isSelected
                                            ? 'bg-blue-600 border-blue-700 text-white cursor-pointer'
                                            : 'bg-emerald-50 border-emerald-500 text-emerald-800 hover:bg-emerald-100 cursor-pointer'
                                      }`}
                                    >
                                      {String(seat.seatNumber).padStart(2, '0')}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Selected Seats Summary */}
              <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">Selected Seats</span>
                  {quantity > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedSeatIds([])}
                      className="text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
                    >
                      Clear Selection
                    </button>
                  )}
                </div>
                {quantity === 0 ? (
                  <p className="text-xs text-slate-500">
                    Click any green seat in the blueprint above to select your tickets.
                  </p>
                ) : (
                  <p className="text-xs font-mono-tabular text-slate-800">
                    {selectedSeatObjects
                      .map((s) => `${s.id} (${s.tier} · ${formatMoney(s.price, currency)})`)
                      .join(', ')}
                  </p>
                )}
              </div>

              {/* Coupons Section */}
              <div className="space-y-3">
                <label
                  htmlFor="coupon-input"
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                >
                  <Tag className="w-3.5 h-3.5 text-slate-500" />
                  <span>Apply Promo Coupon</span>
                </label>

                <div className="flex items-center gap-2">
                  <input
                    id="coupon-input"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter coupon code (e.g. STAGE10)"
                    className="flex-1 px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl font-mono-tabular uppercase focus:bg-white focus:outline-none focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => applyCoupon(couponInput)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    Apply
                  </button>
                  {appliedCouponCode && (
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCouponCode(undefined);
                        setCouponInput('');
                        setCouponMessage(null);
                      }}
                      className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 rounded-xl cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {couponMessage && (
                  <p
                    className={`text-xs font-medium ${
                      couponMessage.type === 'success' ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {couponMessage.text}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {coupons.map((c) => {
                    const isApplied = appliedCouponCode === c.code;
                    return (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => applyCoupon(c.code)}
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          isApplied
                            ? 'border-blue-600 bg-blue-50/70'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-bold text-slate-900 font-mono-tabular">
                          {c.code}
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                          {c.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Selected Seats ({quantity})</span>
                  <span className="font-mono-tabular">{formatMoney(subtotal, currency)}</span>
                </div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Coupon Savings ({appliedCouponCode})</span>
                    <span className="font-mono-tabular">
                      -{formatMoney(couponDiscount, currency)}
                    </span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                  <span>Amount Payable</span>
                  <span className="font-mono-tabular">{formatMoney(afterCoupon, currency)}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={quantity === 0}
                onClick={() => {
                  if (quantity === 0) {
                    setErrorMsg('Please select at least 1 seat from the blueprint.');
                    return;
                  }
                  setErrorMsg(null);
                  setStep(2);
                }}
                className={`w-full py-3 px-4 text-sm font-semibold rounded-xl transition-colors ${
                  quantity === 0
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    : 'bg-slate-900 hover:bg-slate-800 text-white cursor-pointer'
                }`}
              >
                {quantity === 0
                  ? 'Select Seats to Continue'
                  : `Continue to Payment (${formatMoney(afterCoupon, currency)})`}
              </button>
            </div>
          )}

          {/* STEP 2: Payment Methods (UPI / Card with Credit Card Offers / Net Banking) */}
          {step === 2 && (
            <div className="space-y-5">
              {/* Payment Method Selector Tabs */}
              <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('upi');
                    setErrorMsg(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    paymentMethod === 'upi'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>UPI</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('card');
                    setErrorMsg(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    paymentMethod === 'card'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Credit / Debit Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('netbanking');
                    setErrorMsg(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    paymentMethod === 'netbanking'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Net Banking</span>
                </button>
              </div>

              {/* UPI Payment Options */}
              {paymentMethod === 'upi' && (
                <div className="space-y-3 border border-slate-200 rounded-xl divide-y divide-slate-200">
                  <label className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="upi-app"
                        checked={upiApp === 'gpay'}
                        onChange={() => {
                          setUpiApp('gpay');
                          setErrorMsg(null);
                        }}
                        className="accent-blue-600"
                      />
                      <span className="text-sm font-medium text-slate-900">Google Pay</span>
                    </div>
                    <span className="text-xs font-semibold text-blue-600">G Pay</span>
                  </label>

                  <label className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="upi-app"
                        checked={upiApp === 'phonepe'}
                        onChange={() => {
                          setUpiApp('phonepe');
                          setErrorMsg(null);
                        }}
                        className="accent-blue-600"
                      />
                      <span className="text-sm font-medium text-slate-900">PhonePe</span>
                    </div>
                    <span className="text-xs font-semibold text-slate-700">PhonePe</span>
                  </label>

                  <div className="p-4 space-y-3">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="radio"
                        name="upi-app"
                        checked={upiApp === 'upi_id'}
                        onChange={() => {
                          setUpiApp('upi_id');
                          setErrorMsg(null);
                        }}
                        className="accent-blue-600"
                      />
                      <span className="text-sm font-medium text-slate-900">Your UPI ID</span>
                    </label>

                    {upiApp === 'upi_id' && (
                      <div className="flex items-center gap-2 pl-6">
                        <input
                          type="text"
                          value={upiId}
                          onChange={(e) => {
                            setUpiId(e.target.value);
                            setUpiVerified(false);
                          }}
                          placeholder="Enter your UPI ID (e.g. name@okaxis)"
                          className="flex-1 px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyUpi}
                          className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap"
                        >
                          {upiVerified ? 'Verified' : 'Verify'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Credit / Debit Card Form + Credit Card Offers */}
              {paymentMethod === 'card' && (
                <div className="space-y-4">
                  {/* Credit Card Offers */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                        <BadgePercent className="w-4 h-4 text-blue-600" />
                        <span>Credit Card Bank Offers</span>
                      </span>
                      {appliedCardOfferCode && (
                        <button
                          type="button"
                          onClick={() => setAppliedCardOfferCode(undefined)}
                          className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          Remove Offer
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {CREDIT_CARD_OFFERS.map((offer) => {
                        const evalResult = calculateCardOfferDiscount(offer, {
                          subtotalAfterCoupon: afterCoupon,
                          ticketCount: quantity,
                          category: liveEvent.category,
                        });
                        const isSelected =
                          appliedCardOfferCode === offer.code && evalResult.eligible;

                        return (
                          <button
                            key={offer.code}
                            type="button"
                            disabled={!evalResult.eligible}
                            onClick={() =>
                              setAppliedCardOfferCode(isSelected ? undefined : offer.code)
                            }
                            className={`text-left p-3 rounded-xl border transition-colors ${
                              !evalResult.eligible
                                ? 'border-slate-200 bg-white/60 opacity-60 cursor-not-allowed'
                                : isSelected
                                  ? 'border-blue-600 bg-blue-50/70 cursor-pointer'
                                  : 'border-slate-200 bg-white hover:bg-slate-50 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900">
                                {offer.title}
                              </span>
                              <span className="text-[11px] font-mono-tabular font-semibold text-blue-700">
                                {offer.code}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 mt-1">{offer.description}</p>
                            <p
                              className={`text-[11px] font-semibold mt-1.5 ${
                                evalResult.eligible ? 'text-emerald-700' : 'text-slate-500'
                              }`}
                            >
                              {evalResult.eligible
                                ? isSelected
                                  ? `Applied (-${formatMoney(evalResult.discount, currency)})`
                                  : `Save ${formatMoney(evalResult.discount, currency)}`
                                : evalResult.reason}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Card Details */}
                  <div className="space-y-3 p-4 border border-slate-200 rounded-xl">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Card Number
                      </label>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4111 2222 3333 4444"
                        className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg font-mono-tabular focus:bg-white focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Expiry (MM/YY)
                        </label>
                        <input
                          type="text"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          placeholder="09/29"
                          className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg font-mono-tabular focus:bg-white focus:outline-none focus:border-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">CVV</label>
                        <input
                          type="password"
                          maxLength={4}
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          placeholder="123"
                          className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg font-mono-tabular focus:bg-white focus:outline-none focus:border-blue-600"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Net Banking */}
              {paymentMethod === 'netbanking' && (
                <div className="p-4 border border-slate-200 rounded-xl space-y-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Select Your Bank
                  </label>
                  <select
                    value={selectedBank}
                    onChange={(e) => setSelectedBank(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600 cursor-pointer"
                  >
                    <option value="HDFC Bank">HDFC Bank</option>
                    <option value="ICICI Bank">ICICI Bank</option>
                    <option value="State Bank of India">State Bank of India</option>
                    <option value="Axis Bank">Axis Bank</option>
                    <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                  </select>
                </div>
              )}

              {/* Price Details */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>
                    Seats ({selectedSeatObjects.map((s) => s.id).join(', ')})
                  </span>
                  <span className="font-mono-tabular">{formatMoney(subtotal, currency)}</span>
                </div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Promo Discount ({appliedCouponCode})</span>
                    <span className="font-mono-tabular">
                      -{formatMoney(couponDiscount, currency)}
                    </span>
                  </div>
                )}
                {cardOfferDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Credit Card Offer ({appliedCardOfferCode})</span>
                    <span className="font-mono-tabular">
                      -{formatMoney(cardOfferDiscount, currency)}
                    </span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                  <span>Amount Payable</span>
                  <span className="font-mono-tabular">{formatMoney(totalPayable, currency)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleConfirmPayment}
                className="w-full py-3 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                Pay {formatMoney(totalPayable, currency)} & Confirm Booking
              </button>
            </div>
          )}

          {/* STEP 3: Confirmation Receipt */}
          {step === 3 && confirmedBooking && (
            <div className="space-y-5">
              <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-base font-bold text-emerald-950 font-display">
                    Booking Confirmed
                  </h3>
                  <p className="text-sm text-emerald-800 mt-0.5">
                    Your {confirmedBooking.ticketCount} seat(s) are reserved. Reference{' '}
                    <span className="font-mono-tabular font-semibold">{confirmedBooking.id}</span>
                  </p>
                </div>
              </div>

              <div className="p-4 border border-slate-200 rounded-xl space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Reserved Seats</span>
                  <span className="font-mono-tabular font-medium text-slate-900 text-right">
                    {confirmedBooking.seatSummary ||
                      confirmedBooking.seatIds?.join(', ') ||
                      `${confirmedBooking.ticketCount} ticket(s)`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Method</span>
                  <span className="font-medium text-slate-900">
                    {confirmedBooking.paymentDetail}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Paid</span>
                  <span className="font-bold text-slate-900 font-mono-tabular">
                    {formatMoney(confirmedBooking.totalPrice, currency)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 px-4 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  Back to Events
                </button>
                <button
                  type="button"
                  onClick={onViewBookings}
                  className="flex-1 py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  View My Bookings
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
