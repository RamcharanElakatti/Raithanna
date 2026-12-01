import { buyerOrderApi, notificationMessageApi, userApi } from '../../../services/api.js';
import { memoryStore } from '../../../services/dataStore.js';
import { getCurrentUser, setCurrentUser, initAuthSession, AUTH_CHANGE_EVENT } from '../../../services/authSession.js';
import { useEffect, useMemo, useState } from 'react';
import {
  Apple, CalendarDays, ClipboardList, MapPin, PackageCheck,
  Search, ShoppingBasket, Wheat, X
} from 'lucide-react';
import {
  BUSINESS_CROP_LISTINGS_STORAGE_KEY,
  BUSINESS_LISTING_UPDATED_EVENT,
  getBusinessListings,
  syncBusinessListingsFromBackend,
} from '../../../services/businessListings.js';

const LISTINGS_KEY = 'raithanna_farmer_crop_listings';
const DEMO_ORDERS_KEY = 'raithanna_buyer_demo_orders';
const USER_KEY = 'raithannaUser';
const CATEGORIES = ['All Produce', 'Fruits', 'Vegetables', 'Grains & Pulses', 'Other'];
const MARKET_IMAGE = 'https://images.pexels.com/photos/39013185/pexels-photo-39013185/free-photo-of-bustling-outdoor-tomato-market-scene.jpeg?h=1000&w=1500&fit=crop';
const MANGO_IMAGE = 'https://images.pexels.com/photos/30741699/pexels-photo-30741699/free-photo-of-vibrant-mango-display-at-a-local-market.jpeg?h=1000&w=1500&fit=crop';
const RICE_IMAGE = 'https://images.pexels.com/photos/11789292/pexels-photo-11789292.jpeg?h=1000&w=1500&fit=crop';
const FALLBACK_IMAGE = 'https://images.pexels.com/photos/1300972/pexels-photo-1300972.jpeg?auto=compress&cs=tinysrgb&w=1200';
const STAT_COLORS = {
  emerald: 'bg-emerald-50 text-emerald-700',
  green: 'bg-green-50 text-green-700',
  amber: 'bg-amber-50 text-amber-700',
  blue: 'bg-blue-50 text-blue-700',
  purple: 'bg-purple-50 text-purple-700',
};

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-gray-500">{title}</p>
          <p className="mt-1 text-2xl font-extrabold text-gray-900">{value}</p>
          <p className="mt-1 text-[11px] text-gray-500">{subtitle}</p>
        </div>
        <span className={`rounded-lg p-2 ${STAT_COLORS[color] || STAT_COLORS.emerald}`}>
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </article>
  );
}

const DEMO_LISTINGS = [];

function readListings() {
  let savedListings = [];
  try {
    const saved = memoryStore.getItem(LISTINGS_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    savedListings = Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Could not read farmer crop listings.', error);
  }

  try {
    const savedIds = new Set(savedListings.map(({ id }) => id));
    const businessListings = getBusinessListings('crops')
      .filter((listing) => listing?.id && !savedIds.has(listing.id))
      .map((listing) => ({
        ...listing,
        variety: listing.quality || listing.crop,
        unit: listing.quantityUnit === 'quintals' ? 'Quintals' : 'Kg',
        inquiries: Array.isArray(listing.inquiries) ? listing.inquiries : [],
        isDemo: false,
      }));
    return [...savedListings, ...businessListings];
  } catch (error) {
    console.error('Could not load crop listings submitted from Sell my crops.', error);
    return savedListings;
  }
}

function readUser() {
  try {
    return getCurrentUser();
  } catch (error) {
    console.error('Could not read the buyer account.', error);
    return null;
  }
}

function readDemoOrders() {
  try {
    const saved = memoryStore.getItem(DEMO_ORDERS_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Could not read sample produce orders.', error);
    return [];
  }
}

function getCategory(crop = '') {
  const name = crop.toLowerCase();
  if (/mango|banana|orange|apple|grape|papaya|guava|fruit/.test(name)) return 'Fruits';
  if (/tomato|vegetable|chilli|pepper|onion|potato|brinjal|okra|lady.?finger|cucumber/.test(name)) return 'Vegetables';
  if (/paddy|rice|maize|corn|gram|pulse|dal|millet|jowar|bajra|wheat|soy|groundnut|turmeric/.test(name)) return 'Grains & Pulses';
  if (/cotton/.test(name)) return 'Other';
  return 'Other';
}

function money(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `₹${amount.toLocaleString('en-IN')}` : 'Price on request';
}

function priceUnitLabel(listing) {
  if (listing.priceUnit === 'per quintal') return 'Qtl';
  if (listing.priceUnit === 'per kg') return 'Kg';
  return listing.unit === 'Quintals' ? 'Qtl' : listing.unit;
}

function getTodayDate() {
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  return today.toISOString().slice(0, 10);
}

function formatOrderDate(value) {
  if (!value) return '';
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function Buyer() {
  const [listings, setListings] = useState(readListings);
  const [demoOrders, setDemoOrders] = useState(readDemoOrders);
  const [user, setUser] = useState(readUser);
  const [profileDraft, setProfileDraft] = useState(null);
  const [activeTab, setActiveTab] = useState('marketplace');
  const [category, setCategory] = useState('All Produce');
  const [search, setSearch] = useState('');
  const [orderListing, setOrderListing] = useState(null);
  const [orderQuantity, setOrderQuantity] = useState('');
  const [orderDate, setOrderDate] = useState('');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [toast, setToast] = useState('');
  const [isProfileEditorOpen, setIsProfileEditorOpen] = useState(false);

  const buyerName = user?.businessName || user?.fullName || user?.name || 'Buyer';
  const buyerKey = user?.mobile || user?.email || 'guest';
  const savedListingIds = new Set(listings.map(({ id }) => id));
  const marketListings = [
    ...listings,
    ...DEMO_LISTINGS.filter(({ id }) => !savedListingIds.has(id)),
  ];

  useEffect(() => {
    let active = true;
    initAuthSession().then((u) => {
      if (active && u) setUser(u);
    });
    const handleAuthChange = (e) => {
      if (active) setUser(e.detail?.user || getCurrentUser());
    };
    window.addEventListener(AUTH_CHANGE_EVENT, handleAuthChange);
    return () => {
      active = false;
      window.removeEventListener(AUTH_CHANGE_EVENT, handleAuthChange);
    };
  }, []);

  useEffect(() => {
    syncBusinessListingsFromBackend('crops').then(() => {
      setListings(readListings());
    });

    const buyerPhone = user?.mobile || '';
    if (buyerPhone) {
      buyerOrderApi.getBuyerOrders(buyerPhone).then((res) => {
        const orders = res?.data || (Array.isArray(res) ? res : []);
        if (Array.isArray(orders) && orders.length > 0) {
          const mapped = orders.map((o) => ({
            ...o,
            orderId: o.id,
            buyer: o.buyerName,
            buyerKey: o.buyerPhone,
            phone: o.buyerPhone,
            crop: o.cropName,
            quantity: o.quantity,
            unit: o.unit || 'Kg',
            offer: `₹${o.totalPrice}`,
            status: o.status || 'Pending',
            orderDate: o.orderDate || '',
            listing: {
              crop: o.cropName,
              farmerName: 'Farmer',
            },
          }));
          setDemoOrders(mapped);
          memoryStore.setItem(DEMO_ORDERS_KEY, JSON.stringify(mapped));
        }
      }).catch((err) => console.warn('Fetch buyer orders notice:', err.message));
    }
  }, [user]);

  useEffect(() => {
    const syncListings = (event) => {
      if (
        event.type === BUSINESS_LISTING_UPDATED_EVENT ||
        event.key === LISTINGS_KEY ||
        event.key === BUSINESS_CROP_LISTINGS_STORAGE_KEY ||
        event.key === null
      ) {
        setListings(readListings());
      }
      if (event.key === DEMO_ORDERS_KEY || event.key === null) {
        setDemoOrders(readDemoOrders());
      }
    };
    window.addEventListener('storage', syncListings);
    window.addEventListener(BUSINESS_LISTING_UPDATED_EVENT, syncListings);
    return () => {
      window.removeEventListener('storage', syncListings);
      window.removeEventListener(BUSINESS_LISTING_UPDATED_EVENT, syncListings);
    };
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const filteredListings = useMemo(() => marketListings.filter((listing) => {
    const matchesCategory = category === 'All Produce' || getCategory(listing.crop) === category;
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [
      listing.crop,
      listing.variety,
      listing.quality,
      listing.location,
    ].some((value) => String(value || '').toLowerCase().includes(query));
    const availableQuantity = Number(listing.quantity);
    return matchesCategory && matchesSearch && availableQuantity > 0;
  }), [category, marketListings, search]);

  const myOrders = useMemo(() => [
    ...listings.flatMap((listing) =>
    (listing.inquiries || [])
      .filter((inquiry) => inquiry.orderId && inquiry.buyerKey === buyerKey)
      .map((inquiry) => ({ ...inquiry, listing }))
    ),
    ...demoOrders.filter((order) => order.buyerKey === buyerKey),
  ], [buyerKey, demoOrders, listings]);

  const openOrder = (listing) => {
    setOrderListing(listing);
    setOrderQuantity('');
    setOrderDate('');
  };

  const saveProfile = (event) => {
    event.preventDefault();
    const updatedUser = { ...user, ...profileDraft };
    try {
      setCurrentUser(updatedUser);
      if (user?.mobile) {
        userApi.updateProfile(user.mobile, profileDraft).catch(err => console.warn('Profile sync:', err));
      }
      setUser(updatedUser);
      setIsProfileEditorOpen(false);
      setToast('Buyer profile updated.');
    } catch (error) {
      console.error('Could not save the buyer profile.', error);
      setToast('Unable to save your profile. Please try again.');
    }
  };

  const placeOrder = async (event) => {
    event.preventDefault();
    const quantity = Number(orderQuantity);
    const available = Number(orderListing?.quantity);

    if (!orderListing || !Number.isFinite(quantity) || quantity <= 0 || quantity > available) {
      setToast('Enter an order quantity that is available.');
      return;
    }

    const orderId = `ORD-${Date.now()}`;
    const order = {
      id: orderId,
      orderId,
      buyer: buyerName,
      buyerName,
      buyerPhone: user?.mobile || '9876543210',
      buyerKey,
      phone: user?.mobile || '',
      listingId: orderListing.id,
      cropName: orderListing.crop || orderListing.name || 'Produce',
      totalPrice: quantity * Number(orderListing.price || 0),
      deliveryAddress: user?.mandal || user?.district || 'Direct Pickup',
      location: user?.mandal || user?.district || 'Location not provided',
      quantity,
      unit: orderListing.unit,
      orderDate,
      offer: `${money(orderListing.price)} / ${priceUnitLabel(orderListing)}`,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
    if (orderListing.isDemo) {
      const demoOrder = { ...order, listing: orderListing };
      const updatedDemoOrders = [...demoOrders, demoOrder];
      try {
        memoryStore.setItem(DEMO_ORDERS_KEY, JSON.stringify(updatedDemoOrders));
        buyerOrderApi.createOrder(demoOrder).catch(err => console.warn('Demo order sync:', err));
        setDemoOrders(updatedDemoOrders);
        setOrderListing(null);
        setToast(`Sample order ${orderId} saved.`);
      } catch (error) {
        console.error('Could not save the sample produce order.', error);
        setToast('Unable to save the sample order. Please try again.');
      }
      return;
    }
    const farmerRecipientId = orderListing.farmerPhone || orderListing.phone || orderListing.farmerId;
    let farmerNotified = false;
    setIsPlacingOrder(true);
    try {
      await buyerOrderApi.createOrder({ ...order, listingId: orderListing.id, listing: orderListing });

      if (farmerRecipientId) {
        try {
          await notificationMessageApi.createNotification({
            userId: String(farmerRecipientId),
            userRole: 'Farmer',
            title: `New crop order request: ${order.cropName}`,
            message: `${buyerName} requested ${quantity} ${order.unit} of ${order.cropName}. Requested delivery: ${formatOrderDate(orderDate)}.`,
            type: 'buyer-crop-order-request',
            isRead: false,
          });
          farmerNotified = true;
          window.dispatchEvent(new Event('raithanna-notifications-updated'));
        } catch (error) {
          console.error('The order was sent, but the farmer could not be notified.', error);
        }
      } else {
        console.warn('The order was sent, but the listing has no farmer account ID or phone for notifications.');
      }

      const updatedListings = listings.map((listing) =>
        listing.id === orderListing.id
          ? { ...listing, inquiries: [...(listing.inquiries || []), order] }
          : listing
      );
      memoryStore.setItem(LISTINGS_KEY, JSON.stringify(updatedListings));
      setListings(updatedListings);
      setOrderListing(null);
      setToast(
        farmerNotified
          ? `Order ${orderId} sent to ${orderListing.farmerName || 'the farmer'}.`
          : `Order ${orderId} was sent, but the farmer notification could not be delivered.`,
      );
    } catch (error) {
      console.error('Could not save the produce order.', error);
      setToast('Unable to send the order request. Please try again.');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-gray-900 sm:px-7 lg:px-9">
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="rounded-3xl border border-gray-200/80 bg-white p-6 shadow-sm sm:p-9">
          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
            <div>
              <div className="flex flex-col items-start gap-2">
                <span className="block max-w-full break-words text-sm font-bold tracking-wide text-emerald-700 sm:text-base">
                  {user?.businessName || user?.companyName || 'Company name not set'}
                </span>
              </div>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-5xl">
                {buyerName === 'Buyer' ? 'Buy Fresh Farm Produce' : `Welcome, ${buyerName}`}
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-gray-600 sm:text-base">
                Browse produce listed by farmers, compare quality and prices, then order directly from the grower.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {['Farmer-listed produce', 'Direct orders', 'Transparent prices', 'Local harvests'].map((label) => (
                  <span key={label} className="rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-900">
                    {label}
                  </span>
                ))}
              </div>
            </div>
            <div className="relative h-56 overflow-hidden rounded-3xl border border-gray-100 shadow-lg sm:h-64">
              <img
                src={MARKET_IMAGE}
                alt="Fresh agricultural produce at a local market"
                className="h-full w-full object-cover"
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = FALLBACK_IMAGE;
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/70 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 text-white">
                <span className="rounded-md border border-white/30 bg-white/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-xs">
                  Farmer Produce Marketplace
                </span>
                <p className="mt-1 text-xs font-semibold text-emerald-100">Order directly from growers</p>
              </div>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard title="Available Listings" value={filteredListings.length} subtitle="Produce ready to order" icon={PackageCheck} color="emerald" />
          <StatCard title="Requests" value={myOrders.length} subtitle="Orders and enquiries sent" icon={ClipboardList} color="amber" />
          <StatCard title="Accepted" value={myOrders.filter((order) => String(order.status || '').toLowerCase() === 'accepted').length} subtitle="Orders accepted by farmers" icon={Apple} color="blue" />
          <StatCard title="Completed" value={myOrders.filter((order) => String(order.status || '').toLowerCase() === 'completed').length} subtitle="Buyer orders completed" icon={Wheat} color="purple" />
        </section>

        <div className="flex flex-col items-start justify-between gap-3 border-b border-gray-200 pb-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('marketplace')}
              className={`rounded-lg px-4 py-2 text-sm font-bold transition-all ${activeTab === 'marketplace' ? 'bg-emerald-800 text-white shadow-xs' : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-100'}`}
            >
              <ShoppingBasket className="mr-2 inline h-4 w-4 text-emerald-300" />
              Farmer Marketplace ({filteredListings.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`rounded-lg px-4 py-2 text-sm font-bold transition-all ${activeTab === 'orders' ? 'bg-emerald-800 text-white shadow-xs' : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-100'}`}
            >
              <ClipboardList className="mr-2 inline h-4 w-4 text-emerald-500" />
              My Orders & Requests ({myOrders.length})
            </button>
          </div>
        </div>

        {activeTab === 'marketplace' && (
          <section>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row">
              <label className="relative min-w-0 flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search crop, variety or location"
                  className="w-full rounded-lg border border-gray-300 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-600"
                />
              </label>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm"
              >
                {CATEGORIES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>

            {filteredListings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
                <ShoppingBasket className="mx-auto h-12 w-12 text-gray-300" />
                <h2 className="mt-3 font-bold text-gray-800">No produce listings found</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Farmer listings will appear here after they publish their harvest.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredListings.map((listing) => (
                  <article key={listing.id} className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md">
                    <div className="relative h-44 bg-slate-100">
                      <img
                        src={listing.image || MARKET_IMAGE}
                        alt={listing.crop || 'Farm produce'}
                        className="h-full w-full object-cover"
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.onerror = null;
                          event.currentTarget.src = FALLBACK_IMAGE;
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10" />
                      <span className="absolute bottom-3 left-3 rounded-md bg-emerald-700 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                        {listing.crop || 'Farm Produce'}
                      </span>
                      <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-emerald-900">
                        {getCategory(listing.crop)}
                      </span>
                      {listing.isDemo && (
                        <span className="absolute left-3 top-3 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-900">
                          Sample
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <h2 className="text-base font-bold text-gray-900">{listing.variety || listing.crop}</h2>
                      <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                        <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                        {listing.location || 'Location not provided'}
                      </p>
                      <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 p-3 text-xs">
                        <div>
                          <span className="block text-[10px] font-bold uppercase text-emerald-800">Available</span>
                          <span className="font-extrabold text-emerald-900">{listing.quantity} {listing.unit}</span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-bold uppercase text-emerald-800">Price</span>
                          <span className="font-extrabold text-emerald-900">{money(listing.price)} / {priceUnitLabel(listing)}</span>
                        </div>
                      </div>
                      <div className="mt-3 space-y-1 text-xs text-gray-600">
                        {listing.quality && <p><strong>Quality:</strong> {listing.quality}</p>}
                        {listing.harvestDate && <p className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5 text-emerald-600" /><strong>Available:</strong> {listing.harvestDate}</p>}
                        <p><strong>Farmer:</strong> {listing.farmerName || 'Local Farmer'}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openOrder(listing)}
                        className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800"
                      >
                        <ShoppingBasket className="h-4 w-4" />
                        Order from Farmer
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'orders' && (
          <section className="space-y-3">
            {myOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
                <ClipboardList className="mx-auto h-12 w-12 text-gray-300" />
                <h2 className="mt-3 font-bold text-gray-800">No orders or requests yet</h2>
                <p className="mt-1 text-sm text-gray-500">Your farmer orders will appear here.</p>
              </div>
            ) : myOrders.map((order) => (
              <article key={order.orderId} className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-bold text-gray-900">
                    {order.listing.crop} — {order.listing.variety || order.listing.crop}
                  </p>
                  <p className="mt-1 text-xs text-gray-600">
                    {order.requestType ? 'Request' : 'Order'} {order.orderId} · {order.quantity} {order.unit} · {order.offer}
                  </p>
                  {order.requestType ? (
                    <>
                      <p className="mt-1 text-xs text-gray-500">Sent to agent team · Delivery: {order.location}</p>
                      {order.details && <p className="mt-1 text-xs text-gray-500">{order.details}</p>}
                    </>
                  ) : (
                    <>
                      <p className="mt-1 text-xs text-gray-500">Farmer: {order.listing.farmerName || 'Local Farmer'}</p>
                      {order.orderDate && (
                        <p className="mt-1 text-xs text-gray-500">Requested delivery: {formatOrderDate(order.orderDate)}</p>
                      )}
                    </>
                  )}
                </div>
                <span className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold ${
                  String(order.status).toLowerCase() === 'accepted'
                    ? 'bg-green-100 text-green-800'
                    : String(order.status).toLowerCase() === 'rejected'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-amber-100 text-amber-800'
                }`}>{order.status}</span>
              </article>
            ))}
          </section>
        )}
      </div>

      {orderListing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={placeOrder} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Order Produce</h2>
                <p className="mt-1 text-xs text-gray-500">{orderListing.crop} · {orderListing.variety}</p>
              </div>
              <button type="button" onClick={() => setOrderListing(null)} aria-label="Close order form" className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm">
              <p><strong>Available:</strong> {orderListing.quantity} {orderListing.unit}</p>
              <p><strong>Price:</strong> {money(orderListing.price)} / {priceUnitLabel(orderListing)}</p>
            </div>
            <label className="mt-4 block text-sm font-semibold text-gray-800">
              Order quantity ({orderListing.unit})
              <input
                type="number"
                min="1"
                max={Number(orderListing.quantity)}
                step="any"
                required
                value={orderQuantity}
                onChange={(event) => setOrderQuantity(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5 font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="mt-4 block text-sm font-semibold text-gray-800">
              Requested delivery date
              <input
                type="date"
                required
                min={getTodayDate()}
                value={orderDate}
                onChange={(event) => setOrderDate(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5 font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <p className="mt-2 text-xs text-gray-500">Your order and requested date will be sent to the farmer for approval.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setOrderListing(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPlacingOrder}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60"
              >
                {isPlacingOrder ? 'Sending…' : 'Place Order'}
              </button>
            </div>
          </form>
        </div>
      )}

      {isProfileEditorOpen && profileDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={saveProfile} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Edit Buyer Profile</h2>
                <p className="mt-1 text-xs text-gray-500">Update how your buyer account appears.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsProfileEditorOpen(false)}
                aria-label="Close profile editor"
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {[
                ['fullName', 'Name'],
                ['businessName', 'Business name'],
                ['district', 'District'],
                ['mandal', 'Mandal'],
              ].map(([field, label]) => (
                <label key={field} className="block text-sm font-semibold text-gray-800">
                  {label}
                  <input
                    type="text"
                    value={profileDraft[field]}
                    onChange={(event) => setProfileDraft((current) => ({ ...current, [field]: event.target.value }))}
                    className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5 font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </label>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsProfileEditorOpen(false)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button type="submit" className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800">
                Save Profile
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div role="status" className="fixed bottom-6 right-5 z-[60] rounded-xl border border-emerald-200 bg-white px-5 py-4 text-sm font-semibold text-emerald-800 shadow-xl">
          {toast}
        </div>
      )}
    </main>
  );
}
