import { useState } from 'react';
import {
  ArrowLeft,
  CalendarPlus,
  ChevronRight,
  Gift,
  HelpCircle,
  LogOut,
  Award,
  Settings,
  Tag,
  Ticket,
  UtensilsCrossed,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ActivePage, CurrencyCode, LanguageCode } from '../types/booking';
import { CURRENCIES, formatMoney, LANGUAGES, t } from '../utils/i18n';
import { ConfirmDialog } from './ConfirmDialog';

interface ProfileViewProps {
  onBack: () => void;
  onNavigate: (page: ActivePage) => void;
}

type ProfileSubPanel =
  | null
  | 'edit'
  | 'help'
  | 'settings'
  | 'rewards'
  | 'offers'
  | 'gifts'
  | 'food'
  | 'partner';

export function ProfileView({ onBack, onNavigate }: ProfileViewProps) {
  const {
    currentUser,
    bookings,
    coupons,
    currency,
    setCurrency,
    language,
    setLanguage,
    updateUserProfile,
    logoutUser,
  } = useStore();

  const [activePanel, setActivePanel] = useState<ProfileSubPanel>(null);
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  const [editName, setEditName] = useState(currentUser?.name || '');
  const [editPhone, setEditPhone] = useState(currentUser?.phone || '');
  const [editLocation, setEditLocation] = useState(currentUser?.location || 'Mumbai, IN');
  const [panelFeedback, setPanelFeedback] = useState<string | null>(null);

  const [giftRecipient, setGiftRecipient] = useState('');
  const [giftAmount, setGiftAmount] = useState('1000');
  const [selectedSnacks, setSelectedSnacks] = useState<string[]>([]);
  const [helpTopic, setHelpTopic] = useState('Booking & Ticket Cancellation');
  const [helpMessage, setHelpMessage] = useState('');

  if (!currentUser) return null;

  const userBookingCount = bookings.filter(
    (b) => b.userId === currentUser.id && b.status === 'confirmed'
  ).length;
  const rewardPoints = userBookingCount * 120;

  const openPanel = (panel: ProfileSubPanel) => {
    setPanelFeedback(null);
    if (panel === 'edit') {
      setEditName(currentUser.name);
      setEditPhone(currentUser.phone);
      setEditLocation(currentUser.location || 'Mumbai, IN');
    }
    setActivePanel(panel);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateUserProfile({
      name: editName,
      phone: editPhone,
      location: editLocation,
    });
    setPanelFeedback(res.message);
  };

  const toggleSnack = (item: string) => {
    setSelectedSnacks((prev) =>
      prev.includes(item) ? prev.filter((s) => s !== item) : [...prev, item]
    );
  };

  // Sub-panel view with its own Back (<-) button
  if (activePanel) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <button
              type="button"
              onClick={() => {
                setActivePanel(null);
                setPanelFeedback(null);
              }}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 -ml-2.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t(language, 'back')}</span>
            </button>
            <span className="text-xs font-semibold text-slate-500">Account Menu</span>
          </div>

          {panelFeedback && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm font-medium text-emerald-800">
              {panelFeedback}
            </div>
          )}

          {activePanel === 'edit' && (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 font-display">Edit Profile</h2>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  disabled
                  value={currentUser.email}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-500 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl font-mono-tabular focus:bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Save Changes
              </button>
            </form>
          )}

          {activePanel === 'settings' && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold text-slate-900 font-display">Accounts & Settings</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => {
                      setCurrency(e.target.value as CurrencyCode);
                      setPanelFeedback('Currency set to Indian Rupee (INR ₹).');
                    }}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600 cursor-pointer"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Interface Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => {
                      setLanguage(e.target.value as LanguageCode);
                      setPanelFeedback('Interface language updated.');
                    }}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600 cursor-pointer"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {activePanel === 'help' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 font-display">Help Centre</h2>
              <div className="space-y-2 text-sm text-slate-600">
                <p className="font-semibold text-slate-900">Frequently Asked Questions</p>
                <p>• Cancelled tickets before event start automatically refund seats to inventory.</p>
                <p>• Promo codes STAGE10, GROUP20, and WELCOME15 apply inside the checkout modal.</p>
              </div>
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <select
                  value={helpTopic}
                  onChange={(e) => setHelpTopic(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option>Booking & Ticket Cancellation</option>
                  <option>UPI or Card Payment Inquiry</option>
                  <option>Venue Access & Digital Pass</option>
                </select>
                <textarea
                  rows={3}
                  value={helpMessage}
                  onChange={(e) => setHelpMessage(e.target.value)}
                  placeholder="Describe how we can assist you..."
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                />
                <button
                  type="button"
                  onClick={() => {
                    setHelpMessage('');
                    setPanelFeedback(`Support request logged under "${helpTopic}".`);
                  }}
                  className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Submit Support Query
                </button>
              </div>
            </div>
          )}

          {activePanel === 'rewards' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 font-display">Stagepass Rewards</h2>
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500">Available Points</p>
                  <p className="text-2xl font-bold text-slate-900 font-mono-tabular">
                    {rewardPoints} pts
                  </p>
                </div>
                <p className="text-xs text-slate-600 font-mono-tabular">
                  {userBookingCount} confirmed booking(s)
                </p>
              </div>
              <p className="text-sm text-slate-600">
                Earn 120 points on every confirmed ticket booking and unlock complimentary lounge
                and snack upgrades.
              </p>
            </div>
          )}

          {activePanel === 'offers' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 font-display">Latest Offers</h2>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
                {coupons.map((c) => (
                  <div key={c.code} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-slate-900 font-mono-tabular">{c.code}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{c.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(c.code).catch(() => undefined);
                        setPanelFeedback(`Promo code ${c.code} copied for checkout.`);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer shrink-0"
                    >
                      Copy Code
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activePanel === 'gifts' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 font-display">Send a Gift Card</h2>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Recipient Email
                </label>
                <input
                  type="email"
                  value={giftRecipient}
                  onChange={(e) => setGiftRecipient(e.target.value)}
                  placeholder="friend@example.com"
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Gift Value
                </label>
                <select
                  value={giftAmount}
                  onChange={(e) => setGiftAmount(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl font-mono-tabular"
                >
                  <option value="1000">{formatMoney(1000, currency)}</option>
                  <option value="2500">{formatMoney(2500, currency)}</option>
                  <option value="5000">{formatMoney(5000, currency)}</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPanelFeedback(
                    giftRecipient.trim()
                      ? `Digital gift card scheduled for ${giftRecipient.trim()}.`
                      : 'Please enter a recipient email address first.'
                  )
                }
                className="px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Create Gift Voucher
              </button>
            </div>
          )}

          {activePanel === 'food' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 font-display">Food & Beverages</h2>
              <p className="text-sm text-slate-600">
                Pre-order venue refreshments for pickup at the theatre or stadium express counter.
              </p>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
                {[
                  { name: 'Classic Caramel Popcorn + Cold Brew', price: 380 },
                  { name: 'Artisanal Nachos & Salsa Combo', price: 320 },
                  { name: 'Sparkling Mineral Water (2 Bottles)', price: 140 },
                ].map((snack) => {
                  const picked = selectedSnacks.includes(snack.name);
                  return (
                    <label
                      key={snack.name}
                      className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={picked}
                          onChange={() => toggleSnack(snack.name)}
                          className="accent-blue-600"
                        />
                        <span className="text-sm font-medium text-slate-900">{snack.name}</span>
                      </div>
                      <span className="text-sm font-semibold font-mono-tabular text-slate-700">
                        {formatMoney(snack.price, currency)}
                      </span>
                    </label>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() =>
                  setPanelFeedback(
                    selectedSnacks.length > 0
                      ? `Reserved ${selectedSnacks.length} refreshment combo(s) for your upcoming show.`
                      : 'Select at least one refreshment option first.'
                  )
                }
                className="px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Save Snack Pre-Order
              </button>
            </div>
          )}

          {activePanel === 'partner' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 font-display">List your Show</h2>
              <p className="text-sm text-slate-600">
                Event organizers can register an Admin Account on the login portal using access code{' '}
                <span className="font-mono-tabular font-semibold text-slate-900">
                  STAGEPASS-ADMIN
                </span>{' '}
                to publish concerts, conferences, sports, and theatre events directly.
              </p>
              <button
                type="button"
                onClick={() => setPanelFeedback('Organizer partner guide acknowledged.')}
                className="px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Request Organizer Onboarding
              </button>
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {/* Top Back Button + Greeting Header (modeled on user's screenshot) */}
        <div className="p-6 border-b border-slate-200 space-y-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 -ml-2.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t(language, 'back')}</span>
          </button>

          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 font-display">
                Hi, {currentUser.name.split(' ')[0]}!
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
                {currentUser.email} · {currentUser.phone}
                {currentUser.role === 'admin' ? ' · Administrator' : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openPanel('edit')}
              className="text-sm font-semibold text-slate-900 hover:text-blue-600 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              Edit Profile
            </button>
          </div>
        </div>

        {/* Profile Menu Rows */}
        <div className="divide-y divide-slate-200">
          <button
            type="button"
            onClick={() => onNavigate('bookings')}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <Ticket className="w-5 h-5 text-red-500 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Your Bookings</p>
                <p className="text-xs text-slate-500">
                  View your confirmed tickets & cancellations
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => openPanel('help')}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <HelpCircle className="w-5 h-5 text-red-500 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Help Centre</p>
                <p className="text-xs text-slate-500">Need help or have questions?</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => openPanel('settings')}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <Settings className="w-5 h-5 text-red-500 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Accounts & Settings</p>
                <p className="text-xs text-slate-500">
                  Currency ({currency}), Language & Preferences
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => openPanel('rewards')}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <Award className="w-5 h-5 text-red-500 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Rewards</p>
                <p className="text-xs text-slate-500">
                  View your rewards & unlock new ones ({rewardPoints} pts)
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => openPanel('offers')}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <Tag className="w-5 h-5 text-red-500 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Offers</p>
                <p className="text-xs text-slate-500">View the latest promo coupons</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => openPanel('gifts')}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <Gift className="w-5 h-5 text-red-500 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Gift Cards</p>
                <p className="text-xs text-slate-500">Send gift cards to your loved ones</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => openPanel('food')}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <UtensilsCrossed className="w-5 h-5 text-red-500 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Food & Beverages</p>
                <p className="text-xs text-slate-500">
                  Order food & beverages for your show
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() =>
              currentUser.role === 'admin' ? onNavigate('admin') : openPanel('partner')
            }
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <CalendarPlus className="w-5 h-5 text-red-500 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {currentUser.role === 'admin' ? 'Admin Event Console' : 'List your Show'}
                </p>
                <p className="text-xs text-slate-500">
                  {currentUser.role === 'admin'
                    ? 'Create, edit, add seats, or delete events'
                    : 'Got an event? Partner with us'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        {/* Sign Out at the very bottom */}
        <div className="p-6 border-t border-slate-200 bg-slate-50/70">
          <button
            type="button"
            onClick={() => setConfirmSignOut(true)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t(language, 'signOut')}</span>
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmSignOut}
        title="Sign Out of Stagepass?"
        message="You will be returned to the sign-in screen."
        confirmLabel="Yes, Sign Out"
        cancelLabel="No, Stay Signed In"
        danger
        onConfirm={() => {
          setConfirmSignOut(false);
          logoutUser();
        }}
        onCancel={() => setConfirmSignOut(false)}
      />
    </main>
  );
}
