import { adminApi } from '../../services/api.js';
import { memoryStore } from '../../services/dataStore.js';
import { getCurrentUser } from '../../services/authSession.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Bell, BookOpen, Bug, ChartNoAxesCombined, ChevronLeft, Clock, Droplets, Eye, EyeOff, Fence, LayoutDashboard, Leaf, LockKeyhole, LogOut, Mail, Megaphone, Menu, MessageSquare, Search, Settings, ShieldCheck, ShoppingBasket, Sprout, Store, Tractor, TrendingUp, UserRoundCheck, UserRoundCog, Users, Warehouse } from 'lucide-react';
import {
  getAgentApplicationsFromStorage,
  updateAgentApplicationStatusInStorage,
} from "./applicationStore.js";
import { BUSINESS_LISTING_UPDATED_EVENT, getBusinessListings } from "../../services/businessListings.js";
import { landService } from "../../services/tenancyService.js";

const ADMIN_SIDEBAR_SCROLL_KEY = "raithanna-admin-sidebar-scroll";

const AdminActionDialog = (() => {
function AdminActionDialog({
  title,
  description,
  confirmLabel,
  reason,
  showReason = false,
  tone = "danger",
  onReasonChange,
  onCancel,
  onConfirm,
}) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") onCancel();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-action-title"
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="admin-action-title" className="text-xl font-bold text-gray-900">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-gray-600">{description}</p>

        {showReason && (
          <label className="mt-5 block text-sm font-medium text-gray-700" htmlFor="agent-rejection-reason">
            Rejection reason <span className="font-normal text-gray-400">(optional)</span>
            <textarea
              id="agent-rejection-reason"
              value={reason}
              onChange={(event) => onReasonChange(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Add a note for the account record"
              className="mt-2 w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            />
          </label>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white ${
              tone === "primary"
                ? "bg-green-700 hover:bg-green-800"
                : "bg-red-600 hover:bg-red-700"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}

  return AdminActionDialog;
})();

const AdminDetailsDialog = (() => {
function displayValue(value) {
  if (value === undefined || value === null || value === "") {
    return "Not provided";
  }
  if (Array.isArray(value)) {
    return value.length ? value.join(", ") : "Not provided";
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  return String(value);
}

function getStatusStyle(status) {
  if (status === "Pending" || status === "Draft") return "bg-orange-100 text-orange-800";
  if (status === "Blocked" || status === "Rejected") return "bg-red-100 text-red-800";
  if (status === "In Progress" || status === "Reviewed") return "bg-blue-100 text-blue-800";
  if (status === "Sold") return "bg-gray-100 text-gray-700";
  return "bg-green-100 text-green-800";
}

function AdminDetailsDialog({
  title,
  subtitle,
  status,
  sections,
  actions = [],
  onClose,
}) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-details-title"
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="admin-details-title" className="break-words text-xl font-bold text-gray-900">
              {title}
            </h2>
            {subtitle && <p className="mt-1 break-words text-sm text-gray-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            aria-label="Close details"
            onClick={onClose}
            className="shrink-0 rounded-lg p-1 text-2xl leading-none text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          >
            ×
          </button>
        </div>

        {status && (
          <div className="mt-5 flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
            <span className="text-sm font-medium text-gray-600">Current status</span>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(status)}`}>
              {status}
            </span>
          </div>
        )}

        {sections.map((section) => (
          <section key={section.title} className="mt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
              {section.title}
            </h3>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              {section.fields.map(([label, value]) => (
                <div key={label} className="min-w-0 rounded-xl border border-gray-100 p-4">
                  <dt className="text-xs text-gray-500">{label}</dt>
                  <dd className="mt-1 break-words text-sm font-medium text-gray-900">
                    {displayValue(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}

        {actions.length > 0 && (
          <div className="mt-7 flex flex-wrap justify-end gap-3">
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={action.onClick}
                className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  action.tone === "primary"
                    ? "bg-green-700 text-white hover:bg-green-800"
                    : action.tone === "danger"
                      ? "border border-red-200 text-red-700 hover:bg-red-50"
                      : "border border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
              >
                {action.label}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-7 w-full rounded-xl bg-green-700 py-3 text-sm font-semibold text-white transition hover:bg-green-800"
        >
          Close details
        </button>
      </section>
    </div>
  );
}

  return AdminDetailsDialog;
})();

const AdminHeader = (() => {
const adminSections = [
  { label: "Dashboard", path: "/admin/dashboard" },
  { label: "User Management", path: "/admin/users" },
  { label: "Farmers", path: "/admin/farmers" },
  { label: "Crop Listings", path: "/admin/crops" },
  { label: "Vendors", path: "/admin/farmer-vendors" },
  { label: "Crop Disease", path: "/admin/disease" },
  { label: "Vendor Overview", path: "/admin/providers" },
  { label: "Agents", path: "/admin/agents" },
  { label: "Help & Complaints", path: "/admin/help-complaints" },
  { label: "Enquiries & Requests", path: "/admin/enquiries" },
  { label: "Announcements", path: "/admin/announcements" },
  { label: "Reports & Analytics", path: "/admin/reports" },
  { label: "Settings", path: "/admin/settings" },
];

function AdminHeader({ onMenuClick }) {
  const [search, setSearch] = useState("");
  const matches = search.trim()
    ? adminSections.filter((section) => section.label.toLowerCase().includes(search.trim().toLowerCase()))
    : [];

  const logout = async () => {
    try {
      await adminApi.logout();
    } catch (logoutError) {
      console.error("Could not end the admin session on the server.", logoutError);
    }
    window.location.href = "/admin/login";
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (matches[0]) window.location.href = matches[0].path;
  };

  return (
    <header className="h-20 bg-white border-b border-gray-100 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-4 flex-1">
        <button
          type="button"
          aria-label="Open admin navigation"
          onClick={onMenuClick}
          className="lg:hidden p-2 text-gray-600"
        >
          <Menu size={23} />
        </button>

        <form onSubmit={handleSearchSubmit} className="relative hidden w-full max-w-xl sm:block">
          <Search size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            aria-label="Search admin sections"
            aria-expanded={matches.length > 0}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search admin sections..."
            className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-50"
          />
          {matches.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-gray-100 bg-white py-1 shadow-xl">
              {matches.map((section) => (
                <a
                  key={section.path}
                  href={section.path}
                  onClick={() => setSearch("")}
                  className="block px-4 py-3 text-sm text-gray-700 hover:bg-green-50 hover:text-green-800"
                >
                  {section.label}
                </a>
              ))}
            </div>
          )}
        </form>
      </div>

      <div className="flex items-center gap-3 sm:gap-5">
        <a
          href="/admin/enquiries"
          aria-label="Open requests requiring attention"
          title="Review requests"
          className="relative rounded-xl p-2.5 text-gray-600 hover:bg-gray-50"
        >
          <Bell size={21} />
          <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white" />
        </a>

        <div className="hidden sm:block h-9 w-px bg-gray-200" />

        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-green-800 text-white flex items-center justify-center font-semibold">
            A
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-gray-800">
              Admin
            </p>
            <p className="text-xs text-gray-500">
              Super Admin
            </p>
          </div>
        </div>

        <button
          onClick={logout}
          title="Logout"
          className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition"
        >
          <LogOut size={19} />
        </button>
      </div>
    </header>
  );
}

  return AdminHeader;
})();

const AdminSidebar = (() => {
const menuGroups = [
  {
    label: "OVERVIEW",
    items: [
      { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "CORE MANAGEMENT",
    items: [
      { label: "User Management", path: "/admin/users", icon: Users },
      { label: "Farmers", path: "/admin/farmers", icon: Sprout },
      { label: "Crop Listings", path: "/admin/crops", icon: ShoppingBasket },
      { label: "Vendors", path: "/admin/farmer-vendors", icon: Store },
      { label: "Crop Disease", path: "/admin/disease", icon: Bug },
      { label: "Vendor Overview", path: "/admin/providers", icon: UserRoundCog },
      { label: "Agents", path: "/admin/agents", icon: UserRoundCheck },
    ],
  },
  {
    label: "SUPPORT & OPERATIONS",
    items: [
      { label: "Help & Complaints", path: "/admin/help-complaints", icon: MessageSquare },
      { label: "Enquiries & Requests", path: "/admin/enquiries", icon: Bell },
      { label: "Announcements", path: "/admin/announcements", icon: Megaphone },
      { label: "Reports & Analytics", path: "/admin/reports", icon: ChartNoAxesCombined },
    ],
  },
  {
    label: "SYSTEM",
    items: [
      { label: "Settings", path: "/admin/settings", icon: Settings },
    ],
  },
];

function AdminSidebar({ activePage, onClose }) {
  const normalizedPage =
    activePage?.replace(/\/+$/, "") || "/admin/dashboard";
  const navigationRef = useRef(null);

  useEffect(() => {
    const navigation = navigationRef.current;
    const savedScrollTop = sessionStorage.getItem(ADMIN_SIDEBAR_SCROLL_KEY);
    if (!navigation || navigation.clientHeight === 0 || savedScrollTop === null) return;

    navigation.scrollTop = Number(savedScrollTop);
    sessionStorage.removeItem(ADMIN_SIDEBAR_SCROLL_KEY);
  }, []);

  return (
    <aside className="flex h-full min-h-0 w-72 shrink-0 flex-col overflow-hidden bg-[#103d2d] text-white">

      {/* BRAND HEADER */}
      <div className="flex h-20 shrink-0 items-center gap-3 border-b border-white/10 px-6">

        <div className="rounded-xl bg-lime-400 p-2.5">
          <Leaf className="text-green-950" size={25} />
        </div>

        <div>
          <h1 className="text-xl font-bold tracking-tight">
            Raithanna
          </h1>

          <p className="text-xs text-green-200">
            Admin Panel
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="ml-auto rounded-lg p-2 text-green-200 transition hover:bg-white/10 hover:text-white"
          >
            <ChevronLeft size={21} />
          </button>
        )}

      </div>

      <nav
        ref={navigationRef}
        aria-label="Admin navigation"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4"
      >
        {menuGroups.map((group) => (
          <section key={group.label} className="mb-5 last:mb-0">
            <h2 className="px-4 pb-2 text-[10px] font-semibold tracking-[0.18em] text-green-200/55">
              {group.label}
            </h2>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  normalizedPage === item.path ||
                  (item.path === "/admin/providers" &&
                    (normalizedPage.startsWith("/admin/providers/") ||
                      ["/admin/machinery", "/admin/storage"].includes(normalizedPage)));

                return (
                  <a
                    key={item.path}
                    href={item.path}
                    onClick={() => {
                      sessionStorage.setItem(
                        ADMIN_SIDEBAR_SCROLL_KEY,
                        String(navigationRef.current?.scrollTop ?? 0),
                      );
                      onClose?.();
                    }}
                    aria-current={active ? "page" : undefined}
                    className={`group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                      active
                        ? "bg-green-600 text-white shadow-lg shadow-green-950/20"
                        : "text-green-100/80 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon
                      size={19}
                      className={`shrink-0 transition ${
                        active
                          ? "text-white"
                          : "text-green-200 group-hover:text-white"
                      }`}
                    />
                    <span>{item.label}</span>
                    {active && <span className="ml-auto h-2 w-2 rounded-full bg-lime-300" />}
                  </a>
                );
              })}
            </div>
          </section>
        ))}
      </nav>

      {/* PLATFORM STATUS */}
      <div className="shrink-0 border-t border-white/10 p-4">

        <div className="rounded-2xl bg-white/5 p-4">

          <div className="flex items-center gap-2">

            <div className="h-2 w-2 rounded-full bg-lime-400" />

            <span className="text-xs text-green-100">
              Platform Status
            </span>

          </div>

          <p className="mt-2 text-sm font-semibold">
            Administration Portal
          </p>

          <p className="mt-1 text-xs text-green-200/60">
            Raithanna Management
          </p>

        </div>

      </div>

    </aside>
  );
}

  return AdminSidebar;
})();

const AdminLayout = (() => {
function AdminLayout({ activePage, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sessionState, setSessionState] = useState("checking");

  useEffect(() => {
    let active = true;
    adminApi.getSession()
      .then((response) => {
        if (active) {
          setSessionState(response?.success ? "authenticated" : "unauthenticated");
        }
      })
      .catch((sessionError) => {
        console.warn("Unable to verify the admin session.", sessionError);
        if (active) setSessionState("unauthenticated");
      });

    return () => {
      active = false;
    };
  }, []);

  if (sessionState === "checking") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f8f6] text-sm text-gray-600">
        Checking admin session...
      </main>
    );
  }

  if (sessionState === "unauthenticated") {
    window.location.replace("/admin/login");
    return null;
  }

  return (
    <div className="min-h-screen bg-[#f6f8f6] flex">
      {/* Desktop sidebar */}
      <div className="hidden lg:block fixed inset-y-0 left-0 z-40">
        <AdminSidebar activePage={activePage} />
      </div>

      {/* Mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />

          <div className="relative w-72 h-full">
            <AdminSidebar
              activePage={activePage}
              onClose={() => setSidebarOpen(false)}
            />
          </div>
        </div>
      )}

      <div className="flex-1 lg:ml-72 min-w-0">
        <AdminHeader onMenuClick={() => setSidebarOpen(true)} />

        <main className="p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

  return AdminLayout;
})();

const StatCard = (() => {
function StatCard({
  title,
  value,
  change,
  icon: Icon,
  color = "green",
  description,
}) {
  const styles = {
    green: "bg-green-50 text-green-700",
    blue: "bg-blue-50 text-blue-700",
    orange: "bg-orange-50 text-orange-700",
    purple: "bg-purple-50 text-purple-700",
    emerald: "bg-emerald-50 text-emerald-700",
    cyan: "bg-cyan-50 text-cyan-700",
    rose: "bg-rose-50 text-rose-700",
    lime: "bg-lime-50 text-lime-700",
  };

  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-5 hover:shadow-lg hover:shadow-gray-200/50 transition duration-300">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">
            {title}
          </p>

          <h3 className="text-2xl font-bold text-gray-900 mt-3">
            {value}
          </h3>
        </div>

        <div className={`p-3 rounded-xl ${styles[color] || styles.green}`}>
          <Icon size={22} />
        </div>
      </div>

      {(change || description) && (
        <div className="flex items-center gap-2 mt-4">
          {change && (
            <span className="text-xs font-semibold text-green-700 bg-green-50 px-2 py-1 rounded-lg">
              {change}
            </span>
          )}
          {description && <span className="text-xs text-gray-400">{description}</span>}
        </div>
      )}
    </div>
  );
}

  return StatCard;
})();

const UserGrowthChart = (() => {
const MONTHS = ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];

function UserGrowthChart() {
  const [period, setPeriod] = useState(8);
  const offset = MONTHS.length - period;
  const months = MONTHS.slice(offset);
  const farmers = Array(period).fill(0);
  const providers = Array(period).fill(0);

  const getX = (index) => 40 + index * (320 / (period - 1));
  const getY = (value) => 200 - value * 1.55;
  const makePoints = (data) =>
    data.map((value, index) => {
      const x = getX(index);
      const y = getY(value);
      return `${x},${y}`;
    }).join(" ");

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h3 className="text-lg font-bold text-gray-900">
            User Growth
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            Registration growth overview
          </p>
        </div>

        <select
          aria-label="User growth period"
          value={period}
          onChange={(event) => setPeriod(Number(event.target.value))}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-600 outline-none"
        >
          <option value={8}>Last 8 Months</option>
          <option value={6}>Last 6 Months</option>
          <option value={12}>Last 12 Months</option>
        </select>
      </div>

      <div className="flex gap-5 mb-5">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span className="w-3 h-3 rounded-full bg-green-800" />
          Farmers
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span className="w-3 h-3 rounded-full bg-lime-500" />
          Providers
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg viewBox="0 0 400 240" className="w-full min-w-[350px]">
          {[50, 100, 150, 200].map((y) => (
            <line
              key={y}
              x1="35"
              y1={y}
              x2="390"
              y2={y}
              stroke="#e5e7eb"
              strokeDasharray="4 5"
            />
          ))}

          <polyline
            points={makePoints(farmers)}
            fill="none"
            stroke="#166534"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <polyline
            points={makePoints(providers)}
            fill="none"
            stroke="#84cc16"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {farmers.map((v, i) => (
            <circle
              key={`f${i}`}
              cx={getX(i)}
              cy={getY(v)}
              r="4"
              fill="#166534"
            />
          ))}

          {providers.map((v, i) => (
            <circle
              key={`p${i}`}
              cx={getX(i)}
              cy={getY(v)}
              r="4"
              fill="#84cc16"
            />
          ))}
        </svg>
      </div>

      <div className="grid grid-cols-8 text-xs text-gray-400 mt-1">
        {months.map((m) => (
          <span key={m} className="text-center">{m}</span>
        ))}
      </div>
    </div>
  );
}

  return UserGrowthChart;
})();

const UserDistribution = (() => {
const data = [
  { name: "Farmers", count: "0", color: "bg-green-700", icon: Sprout },
  { name: "Service Providers", count: "0", color: "bg-lime-500", icon: Tractor },
  { name: "Storage Providers", count: "0", color: "bg-blue-500", icon: Warehouse },
  { name: "Others", count: "0", color: "bg-orange-400", icon: Users },
];

function UserDistribution() {
  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-5 sm:p-6">
      <div className="mb-6">
        <h3 className="text-lg font-bold text-gray-900">
          User Distribution
        </h3>
        <p className="text-sm text-gray-500 mt-1">
          Platform user breakdown
        </p>
      </div>

      <div className="flex items-center justify-center mb-8">
        <div className="w-44 h-44 rounded-full relative flex items-center justify-center"
          style={{
            background: "conic-gradient(#e5e7eb 0% 100%)"
          }}
        >
          <div className="w-28 h-28 bg-white rounded-full flex flex-col items-center justify-center">
            <Users size={24} className="text-green-700 mb-1" />
            <span className="text-xl font-bold text-gray-900">0</span>
            <span className="text-xs text-gray-500">Users</span>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {data.map((item) => {
          const Icon = item.icon;

          return (
            <div key={item.name} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${item.color}`} />
                <Icon size={17} className="text-gray-500" />
                <span className="text-sm text-gray-600">
                  {item.name}
                </span>
              </div>

              <span className="text-sm font-semibold text-gray-800">
                {item.count}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

  return UserDistribution;
})();

const RecentActivities = (() => {
const activities = [];

function RecentActivities() {
  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-5 sm:p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-gray-900">
            Recent Activities
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            Latest platform updates
          </p>
        </div>

        <a href="/admin/users" className="text-sm font-semibold text-green-700 hover:underline">
          View All
        </a>
      </div>

      <div className="space-y-5">
        {activities.length === 0 && (
          <p className="text-sm text-gray-500">No recent activities.</p>
        )}
        {activities.map((item, index) => {
          const Icon = item.icon;

          return (
            <div key={index} className="flex gap-4 items-start">
              <div className={`p-3 rounded-xl ${item.color}`}>
                <Icon size={19} />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800">
                  {item.title}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  {item.detail}
                </p>
              </div>

              <span className="text-xs text-gray-400 whitespace-nowrap">
                {item.time}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

  return RecentActivities;
})();

const PendingApprovals = (() => {
const approvals = [];

function PendingApprovals() {
  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-5 sm:p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-gray-900">
            Pending Approvals
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            Items requiring attention
          </p>
        </div>

        <a href="/admin/enquiries" className="text-sm font-semibold text-green-700 hover:underline">
          View All
        </a>
      </div>

      <div className="space-y-4">
        {approvals.length === 0 && (
          <p className="text-sm text-gray-500">No pending approvals.</p>
        )}
        {approvals.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="flex items-center gap-3 p-3 border border-gray-100 rounded-xl hover:bg-gray-50 transition"
            >
              <div className={`p-3 rounded-xl ${item.color}`}>
                <Icon size={19} />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800">
                  {item.title}
                </p>

                <p className="text-xs text-gray-500 mt-1">
                  {item.detail}
                </p>
              </div>

              <div className="text-right">
                <span className="bg-orange-50 text-orange-700 px-3 py-1.5 rounded-lg text-sm font-bold">
                  {item.count}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

  return PendingApprovals;
})();

const DashboardOverview = (() => {
function DashboardOverview() {
  return (
    <div className="space-y-8">
      {/* Page heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Dashboard
          </h1>

          <p className="text-gray-500 mt-2">
            Overview of Raithanna platform activities.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-600">
          <Clock size={17} className="text-green-700" />
          Last 30 Days
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Farmers"
          value="0"
          icon={Users}
          color="green"
        />

        <StatCard
          title="Service Providers"
          value="0"
          icon={Tractor}
          color="blue"
        />

        <StatCard
          title="Field Agents"
          value="0"
          icon={UserRoundCheck}
          color="cyan"
        />

        <StatCard
          title="Crop Listings"
          value="0"
          icon={Sprout}
          color="orange"
        />

        <StatCard
          title="Pending Requests"
          value="0"
          icon={Clock}
          color="purple"
        />

        <StatCard
          title="Storage Providers"
          value="0"
          icon={Warehouse}
          color="emerald"
        />

        <StatCard
          title="Active Deals"
          value="0"
          icon={TrendingUp}
          color="lime"
        />

        <StatCard
          title="Total Enquiries"
          value="0"
          icon={MessageSquare}
          color="cyan"
        />

        <StatCard
          title="Verified Users"
          value="0"
          icon={ShieldCheck}
          color="rose"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <UserGrowthChart />
        <UserDistribution />
      </div>

      {/* Activity and approvals */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <RecentActivities />
        <PendingApprovals />
      </div>

    </div>
  );
}

  return DashboardOverview;
})();

const AdminLogin = (() => {
function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const fillDemoCredentials = () => {
    setEmail("admin@gmail.com");
    setPassword("admin123");
    setError("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    try {
      const response = await adminApi.login({
        email: email.trim(),
        password,
      });
      if (!response?.success) {
        throw new Error(response?.message || "Admin login failed.");
      }
      window.location.href = "/admin/dashboard";
    } catch (loginError) {
      console.error("Admin login failed.", loginError);
      setError(
        loginError.response?.data?.message ||
        loginError.message ||
        "Invalid admin email or password.",
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7f2] flex">
      {/* Left side */}
      <div className="hidden lg:flex w-1/2 relative overflow-hidden bg-[#063d2b]">
        <div className="absolute inset-0 bg-gradient-to-br from-[#064e36] via-[#0b5a3b] to-[#123d2c]" />

        <div className="absolute -top-24 -left-24 w-96 h-96 bg-green-400/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-lime-400/10 rounded-full blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between p-14 w-full">
          <div className="flex items-center gap-3">
            <div className="bg-lime-400 p-3 rounded-2xl">
              <Leaf className="text-green-950" size={30} />
            </div>

            <div>
              <h1 className="text-3xl font-bold text-white">
                Raithanna
              </h1>
              <p className="text-green-200 text-sm">
                Agriculture Digital Platform
              </p>
            </div>
          </div>

          <div className="max-w-lg">
            <p className="text-lime-300 font-semibold mb-4">
              ADMINISTRATION PORTAL
            </p>

            <h2 className="text-5xl font-bold text-white leading-tight">
              Empowering
              <span className="text-lime-300"> Farmers.</span>
              <br />
              Managing
              <span className="text-lime-300"> Growth.</span>
            </h2>

            <p className="text-green-100/80 text-lg mt-6 leading-8">
              Manage farmers, agricultural services, crop listings,
              storage facilities and the entire Raithanna ecosystem
              from one centralized platform.
            </p>
          </div>

          <div className="border-t border-white/10 pt-6">
            <p className="text-green-100/60 text-sm">
              Raithanna Administration · Secure Management Portal
            </p>
          </div>
        </div>
      </div>

      {/* Right side */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-10">
            <div className="bg-green-700 p-3 rounded-xl">
              <Leaf className="text-white" size={28} />
            </div>
            <h1 className="text-2xl font-bold text-green-900">
              Raithanna
            </h1>
          </div>

          <div className="bg-white rounded-3xl border border-gray-100 shadow-xl shadow-green-900/5 p-8 sm:p-10">
            <div className="mb-8">
              <div className="w-14 h-14 rounded-2xl bg-green-50 flex items-center justify-center mb-5">
                <LockKeyhole className="text-green-700" size={26} />
              </div>

              <h2 className="text-3xl font-bold text-gray-900">
                Admin Login
              </h2>

              <p className="text-gray-500 mt-2">
                Sign in to access the administration dashboard.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <div className="flex items-center justify-between gap-4 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                <p className="min-w-0 leading-6">
                  <span className="block font-semibold">Demo Super Admin:</span>
                  admin@gmail.com <span aria-hidden="true">•</span> admin123
                </p>
                <button
                  type="button"
                  onClick={fillDemoCredentials}
                  className="shrink-0 rounded-lg bg-green-600 px-4 py-2 font-semibold text-white transition hover:bg-green-700"
                >
                  Auto Fill
                </button>
              </div>

              <div>
                <label htmlFor="admin-email" className="text-sm font-semibold text-gray-700">
                  Email Address
                </label>

                <div className="mt-2 relative">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="w-full pl-12 pr-4 py-3.5 border border-gray-200 rounded-xl outline-none focus:border-green-600 focus:ring-4 focus:ring-green-50 transition"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-password" className="text-sm font-semibold text-gray-700">
                  Password
                </label>

                <div className="mt-2 relative">
                  <LockKeyhole
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-12 pr-12 py-3.5 border border-gray-200 rounded-xl outline-none focus:border-green-600 focus:ring-4 focus:ring-green-50 transition"
                  />

                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-green-700"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {error && (
                <p className="text-sm text-red-600">{error}</p>
              )}

              <button
                type="submit"
                className="w-full bg-green-800 hover:bg-green-900 text-white py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 shadow-lg shadow-green-900/10 transition"
              >
                Sign In
                <ArrowRight size={18} />
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-xs text-gray-400">
                Authorized administrators only
              </p>
            </div>
          </div>

          <p className="text-center text-sm text-gray-400 mt-6">
            © 2026 Raithanna Agriculture Platform
          </p>
        </div>
      </div>
    </div>
  );
}

  return AdminLogin;
})();

const AdminDashboard = (() => {
function AdminDashboard() {
  return (
    <AdminLayout activePage="/admin/dashboard">
      <DashboardOverview />
    </AdminLayout>
  );
}

  return AdminDashboard;
})();

const FarmerVendorManagement = (() => {
const listingSources = [
  { type: "crops", category: "Crops" },
  { type: "lands", category: "Land" },
  { type: "inventory", category: "Agri-Inputs & Equipment" },
  { type: "valueAddition", category: "Value addition & processing" },
  { type: "storageFacilities", category: "Storage facilities" },
];

const demoListings = [];

const statusColors = {
  Active: "bg-green-100 text-green-700",
  Pending: "bg-orange-100 text-orange-700",
  Sold: "bg-gray-100 text-gray-700",
  Blocked: "bg-red-100 text-red-700",
};

function formatListingDate(value) {
  if (!value) return "Date not provided";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date not provided"
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function normalizeListing(source, listing) {
  let category = source.category;
  let title = "Business listing";
  let quantity = "Not provided";
  let price = "Not provided";
  let details = [];

  if (source.type === "crops") {
    category = "Crops";
    title = listing.crop || title;
    quantity = listing.quantity ? `${listing.quantity} quintals` : quantity;
    price = listing.price ? `₹${listing.price} / quintal` : price;
    details = [["Quality / grade", listing.quality], ["Harvest date", formatListingDate(listing.harvestDate)], ["Pickup location", listing.location]];
  } else if (source.type === "lands") {
    category = "Land";
    title = listing.landName || `Farmland · Survey ${listing.surveyNumber || "details"}`;
    quantity = listing.area ? `${listing.area} ${listing.unit || "acres"}` : quantity;
    price = listing.proposedRent ? `₹${listing.proposedRent} / ${listing.leaseDuration || "lease"}` : price;
    details = [["Survey number", listing.surveyNumber], ["Lease duration", listing.leaseDuration], ["Village / mandal", [listing.village, listing.mandal].filter(Boolean).join(", ")]];
  } else if (source.type === "inventory") {
    category = listing.category || "Agri-Inputs & Equipment";
    title = listing.name || listing.type || title;
    quantity = listing.quantity ? `${listing.quantity} ${listing.unit || "units"}` : quantity;
    price = listing.price ? `₹${listing.price}${listing.priceBasis ? ` / ${listing.priceBasis}` : ""}` : price;
    details = [["Item type", listing.type], ["Brand / variety", listing.brand], ["Rental duration", listing.duration && `${listing.duration} days`], ["Description", listing.description]];
  } else if (source.type === "valueAddition") {
    category = "Value addition & processing";
    title = listing.facilityName || title;
    quantity = listing.capacity ? `${listing.capacity} ${listing.unit || ""}`.trim() : quantity;
    price = "Contact farmer";
    details = [["Processing category", listing.facilityType], ["Services", listing.details], ["Contact", listing.contact]];
  } else if (source.type === "storageFacilities") {
    category = "Storage facilities";
    title = listing.facilityName || title;
    quantity = listing.availableCapacity
      ? `${listing.availableCapacity} ${listing.capacityUnit || ""} available`.trim()
      : quantity;
    price = listing.rentalPrice
      ? `₹${listing.rentalPrice} / ${[listing.weightUnit, listing.rentalDuration].filter(Boolean).join(" / ")}`
      : price;
    details = [["Storage type", listing.storageType], ["Total capacity", listing.totalCapacity && `${listing.totalCapacity} ${listing.capacityUnit || ""}`], ["Suitable produce", listing.suitableCrops], ["Description", listing.description], ["Contact", listing.contact]];
  }

  return {
    id: listing.id || `${source.type}-${listing.createdAt || title}`,
    farmer: listing.farmerName || listing.ownerName || "Farmer name not provided",
    category,
    title,
    location: listing.location || [listing.village, listing.mandal, listing.district].filter(Boolean).join(", ") || "Location not provided",
    price,
    quantity,
    status: listing.status || "Active",
    date: formatListingDate(listing.createdAt),
    details: details.filter(([, value]) => value !== undefined && value !== ""),
  };
}

async function readBusinessCenterListings() {
  const listings = listingSources
    .filter((source) => source.type !== "lands")
    .flatMap((source) =>
      getBusinessListings(source.type).map((listing) => normalizeListing(source, listing))
    );
  const landListings = await landService.getAllLands();
  return [
    ...listings,
    ...landListings.map((listing) => normalizeListing({ type: "lands" }, listing)),
  ];
}

function FarmerVendorManagement() {
  const [listings, setListings] = useState([]);
  const [usingDemoData, setUsingDemoData] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [selectedListing, setSelectedListing] = useState(null);

  useEffect(() => {
    async function refreshListings() {
      try {
        const businessListings = await readBusinessCenterListings();
        setListings(businessListings.length ? businessListings : demoListings);
        setUsingDemoData(businessListings.length === 0);
        setLoadError("");
      } catch (error) {
        console.error("Unable to load Farmer Business Center listings.", error);
        setListings([]);
        setUsingDemoData(false);
        setLoadError("Business Center listings could not be loaded. Please refresh and try again.");
      } finally {
        setLoading(false);
      }
    }

    function handleStorageChange(event) {
      if (event.key === null || event.key?.startsWith("raithanna-business-") || event.key === "raithanna-land-listings") {
        refreshListings();
      }
    }

    refreshListings();
    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("raithanna-store-updated", refreshListings);
    window.addEventListener(BUSINESS_LISTING_UPDATED_EVENT, refreshListings);
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("raithanna-store-updated", refreshListings);
      window.removeEventListener(BUSINESS_LISTING_UPDATED_EVENT, refreshListings);
    };
  }, []);

  const categories = [...new Set(listings.map((listing) => listing.category))];
  const filteredListings = useMemo(() => listings.filter((listing) => {
    const matchesSearch = Object.values(listing).flat().join(" ").toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === "All categories" || listing.category === categoryFilter;
    const matchesStatus = statusFilter === "All statuses" || listing.status === statusFilter;
    return matchesSearch && matchesCategory && matchesStatus;
  }), [listings, search, categoryFilter, statusFilter]);
  const activeCount = listings.filter((listing) => listing.status === "Active").length;
  const pendingCount = listings.filter((listing) => listing.status === "Pending").length;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-green-700">Farmer Business Center</p>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">Vendors</h1>
        <p className="mt-1 text-sm text-gray-500">Review items and services listed by farmers, separately from registered service providers.</p>
      </header>

      {usingDemoData && (
        <p className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          Showing sample listings. Farmer Business Center listings will appear here when available.
        </p>
      )}
      {loadError && <p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</p>}
      {loading && <p className="text-sm text-gray-500">Loading Farmer Business Center listings...</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Total listings", listings.length, "bg-green-50 text-green-700"],
          ["Active listings", activeCount, "bg-blue-50 text-blue-700"],
          ["Pending review", pendingCount, "bg-orange-50 text-orange-700"],
          ["Business categories", categories.length, "bg-purple-50 text-purple-700"],
        ].map(([label, value, color]) => (
          <div key={label} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">{label}</p>
              <span className={`rounded-xl px-3 py-2 text-sm font-bold ${color}`}>●</span>
            </div>
            <p className="mt-4 text-3xl font-bold text-gray-900">{value}</p>
            <p className="mt-2 text-xs text-gray-400">{usingDemoData ? "Sample data" : "Business Center"}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <input
            aria-label="Search farmer vendor listings"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search farmer, product or location..."
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600 lg:max-w-md"
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            <select aria-label="Filter by listing category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="rounded-xl border border-gray-200 px-4 py-3 text-sm">
              <option>All categories</option>
              {categories.map((category) => <option key={category}>{category}</option>)}
            </select>
            <select aria-label="Filter by listing status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-xl border border-gray-200 px-4 py-3 text-sm">
              <option>All statuses</option>
              {["Active", "Pending", "Sold", "Blocked"].map((status) => <option key={status}>{status}</option>)}
            </select>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 p-5">
          <div>
            <h2 className="font-semibold text-gray-900">Business Center Listings</h2>
            <p className="mt-1 text-sm text-gray-500">Farmer-owned products, equipment, land and facilities</p>
          </div>
          <span className="text-sm text-gray-500">{filteredListings.length} listings</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                {["Listing", "Farmer", "Category", "Location", "Price / quantity", "Status", "Actions"].map((heading) => (
                  <th key={heading} className="px-5 py-4">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredListings.map((listing) => (
                <tr key={listing.id} className="hover:bg-gray-50">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-gray-900">{listing.title}</p>
                    <p className="mt-1 text-xs text-gray-500">{listing.id} · {listing.date}</p>
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-700">{listing.farmer}</td>
                  <td className="px-5 py-4 text-sm text-gray-700">{listing.category}</td>
                  <td className="px-5 py-4 text-sm text-gray-700">{listing.location}</td>
                  <td className="px-5 py-4 text-sm text-gray-700">
                    <p className="font-medium">{listing.price}</p>
                    <p className="mt-1 text-xs text-gray-500">{listing.quantity}</p>
                  </td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusColors[listing.status] || "bg-gray-100 text-gray-700"}`}>{listing.status}</span>
                  </td>
                  <td className="px-5 py-4">
                    <button type="button" onClick={() => setSelectedListing(listing)} className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100">
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredListings.length === 0 && !loading && !loadError && <p className="p-10 text-center text-sm text-gray-500">No listings match your filters.</p>}
        </div>
      </section>

      {selectedListing && (
        <AdminDetailsDialog
          title={selectedListing.title}
          subtitle={`${selectedListing.category} · ${selectedListing.id} · Listed by ${selectedListing.farmer}`}
          status={selectedListing.status}
          onClose={() => setSelectedListing(null)}
          sections={[
            {
              title: "Listing information",
              fields: [
                ["Farmer", selectedListing.farmer],
                ["Category", selectedListing.category],
                ["Location", selectedListing.location],
                ["Price / rate", selectedListing.price],
                ["Quantity / capacity", selectedListing.quantity],
                ["Date listed", selectedListing.date],
              ],
            },
            { title: "Listing details", fields: selectedListing.details },
          ]}
        />
      )}
    </div>
  );
}

  return FarmerVendorManagement;
})();

const UserManagement = (() => {
const initialUsers = [];

const USER_STATUSES_KEY = "raithanna-admin-user-statuses";

function getUserStatusOverrides() {
  const savedStatuses = memoryStore.getItem(USER_STATUSES_KEY);
  if (!savedStatuses) return {};
  try {
    const parsedStatuses = JSON.parse(savedStatuses);
    if (!parsedStatuses || typeof parsedStatuses !== "object" || Array.isArray(parsedStatuses)) {
      throw new Error("Saved user statuses must be an object.");
    }
    return parsedStatuses;
  } catch (error) {
    console.error("Could not load saved user statuses.", error);
    return {};
  }
}

function getRegisteredUser() {
  try {
    const user = getCurrentUser();
    if (!user || typeof user !== "object" || !user.fullName) return null;
    if (user.role === "Agent") return null;
    const roleFields = [
      ["Registered role", user.role],
      ["Vendor type", user.vendorType || user.vendorTypes?.join(", ")],
    ].filter(([, value]) => value);
    return {
      id: "registered-current-user",
      name: user.fullName,
      email: user.email,
      phone: user.mobile,
      role: user.role,
      date: "Not provided",
      status: "Pending",
      accountId: "Current browser account",
      lastActive: "Not provided",
      state: user.state,
      district: user.district,
      mandal: user.mandal,
      village: user.village,
      documents: user.documents || user.documentNames,
      profile: { label: `${user.role || "User"} registration details`, fields: roleFields },
    };
  } catch (error) {
    console.error("Could not read the registered user account.", error);
    return null;
  }
}

function getAgentApplicationUsers() {
  return getAgentApplicationsFromStorage().map((application) => {
    const submittedAt = new Date(application.createdAt);
    const documents = application.documents || application.documentNames;
    const documentList = Array.isArray(documents) ? documents.join(", ") : documents;
    const registrationFields = [
      ["Full name", application.fullName],
      ["Email address", application.email],
      ["Mobile number", application.mobile],
      ["Coverage area", application.coverageArea],
      ["State", application.state],
      ["District", application.district],
      ["Mandal", application.mandal],
      ["Village", application.village],
      ["Verification documents", documentList],
    ].filter(([, value]) => value);

    return {
      id: application.id,
      applicationId: application.id,
      name: application.fullName || "Agent applicant",
      email: application.email,
      phone: application.mobile,
      role: "Agent",
      date: Number.isNaN(submittedAt.getTime())
        ? "Not provided"
        : submittedAt.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
      status: application.status,
      accountId: application.accountId || (application.status === "Rejected" ? "Rejected application" : "Awaiting approval"),
      lastActive: "Not available",
      state: application.state,
      district: application.district,
      mandal: application.mandal,
      village: application.village,
      coverageArea: application.coverageArea,
      documents,
      rejectionReason: application.rejectionReason || "",
      profile: { label: "Agent registration details", fields: registrationFields },
    };
  });
}

function getInitialUsers() {
  const registeredUser = getRegisteredUser();
  const users = !registeredUser || initialUsers.some((user) => user.phone === registeredUser.phone)
    ? initialUsers
    : [...initialUsers, registeredUser];
  const agentApplications = getAgentApplicationUsers();
  const usersWithApplications = [
    ...users,
    ...agentApplications.filter((application) =>
      !users.some((user) => user.phone === application.phone),
    ),
  ];
  const statusOverrides = getUserStatusOverrides();
  return usersWithApplications.map((user) => {
    if (user.applicationId) return user;
    const override = statusOverrides[user.id];
    return {
      ...user,
      status: typeof override === "string" ? override : override?.status || user.status,
      rejectionReason: typeof override === "object" ? override?.rejectionReason || "" : "",
    };
  });
}

function mapBackendUser(user) {
  const role = user.role || "User";
  const status = String(user.status || "Active");
  const normalizedStatus = ["Blocked", "Suspended", "Banned"].includes(status)
    ? "Blocked"
    : role.toLowerCase() === "vendor"
      ? user.vendorApprovalStatus || "Pending"
      : status;
  const extraFields = [];

  if (user.extraDataJson) {
    try {
      const extraData = JSON.parse(user.extraDataJson);
      if (extraData && typeof extraData === "object" && !Array.isArray(extraData)) {
        extraFields.push(
          ...Object.entries(extraData).map(([key, value]) => [
            key.replace(/([a-z])([A-Z])/g, "$1 $2"),
            typeof value === "string" ? value : JSON.stringify(value),
          ]),
        );
      } else {
        extraFields.push(["Additional profile details", String(extraData)]);
      }
    } catch (error) {
      console.error("Could not parse a registered user's additional profile details.", error);
      extraFields.push(["Additional profile details", user.extraDataJson]);
    }
  }

  const profileFields = [
    ["Business name", user.businessName],
    ["Owner name", user.ownerName],
    ["Vendor type", user.vendorType || user.vendorTypes],
    ["Address", user.address],
    ["State", user.state],
    ["District", user.district],
    ["Mandal", user.mandal],
    ["Village", user.village],
    ["Tagline", user.tagline],
    ["Experience", user.experienceYears],
    ["License number", user.licenseNumber],
    ["Service area", user.serviceArea],
    ["Contact number", user.contactNumber],
    ...extraFields,
  ].filter(([, value]) => value);

  const createdAt = user.createdAt ? new Date(user.createdAt) : null;

  return {
    id: user.id,
    name: user.fullName || user.ownerName || "Unnamed user",
    email: user.email,
    phone: user.mobile || "Not provided",
    role,
    date: createdAt && !Number.isNaN(createdAt.getTime())
      ? createdAt.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "Not provided",
    status: normalizedStatus,
    accountId: `User #${user.id}`,
    lastActive: "Not available",
    state: user.state,
    district: user.district,
    mandal: user.mandal,
    village: user.village,
    profile: { label: `${role} profile`, fields: profileFields },
  };
}

function UserManagementContent({ initialRole }) {
  const [users, setUsers] = useState(getInitialUsers);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState(initialRole);
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedUser, setSelectedUser] = useState(null);
  const [statusError, setStatusError] = useState("");
  const [pendingAction, setPendingAction] = useState(null);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    let active = true;

    adminApi.getUsers()
      .then((response) => {
        if (!response?.success || !Array.isArray(response.data)) {
          throw new Error(response?.message || "The server returned an invalid user list.");
        }

        const backendUsers = response.data.map(mapBackendUser);
        const supplementalUsers = getInitialUsers().filter(
          (localUser) => !backendUsers.some((backendUser) => (
            backendUser.phone && backendUser.phone === localUser.phone
          )),
        );

        if (active) {
          setUsers([...backendUsers, ...supplementalUsers]);
          setLoadError("");
        }
      })
      .catch((error) => {
        console.error("Could not load registered user profiles.", error);
        if (active) {
          setLoadError(
            error.response?.data?.message ||
            error.message ||
            "Could not load registered user profiles.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingUsers(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timeoutId = window.setTimeout(() => setToastMessage(""), 4000);
    return () => window.clearTimeout(timeoutId);
  }, [toastMessage]);

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      [user.name, user.email, user.phone, user.accountId, user.district]
        .some((value) => String(value || "").toLowerCase().includes(search.toLowerCase()));

    const matchesRole = roleFilter === "All" || user.role === roleFilter;
    const matchesStatus = statusFilter === "All" || user.status === statusFilter;

    return matchesSearch && matchesRole && matchesStatus;
  });

  const changeStatus = (user, status, rejectionReason = "") => {
    try {
      let updatedApplication = null;
      if (user.applicationId) {
        updatedApplication = updateAgentApplicationStatusInStorage(
          user.applicationId,
          status,
          rejectionReason,
        );
      }

      const nextUsers = users.map((currentUser) =>
        currentUser.id === user.id
          ? {
          ...currentUser,
          status,
          accountId:
            updatedApplication?.accountId ||
            (status === "Rejected" ? "Rejected application" : currentUser.accountId),
          rejectionReason:
            updatedApplication?.rejectionReason ||
            (status === "Rejected" ? rejectionReason.trim() : currentUser.rejectionReason),
            }
          : currentUser,
      );
      if (!user.applicationId) {
        const nextOverrides = Object.fromEntries(
          nextUsers
            .filter((currentUser) => !currentUser.applicationId)
            .map((currentUser) => [
          currentUser.id,
          {
            status: currentUser.status,
            rejectionReason: currentUser.rejectionReason || "",
          },
            ]),
        );
        memoryStore.setItem(USER_STATUSES_KEY, JSON.stringify(nextOverrides));
        if (typeof user.id === "number") {
          adminApi.updateUserStatus(user.id, status).catch((error) => {
            console.error("Could not save the user status.", error);
            setStatusError(
              error.response?.data?.message ||
              error.message ||
              "The user status could not be saved.",
            );
          });
        }
      }

      setUsers(nextUsers);
      setSelectedUser((selected) => selected?.id === user.id
        ? nextUsers.find((currentUser) => currentUser.id === user.id)
        : selected);
      setStatusError("");
      return true;
    } catch (error) {
      console.error("Could not save the agent or user status.", error);
      setStatusError(error.message || "The status could not be saved. Check browser storage and try again.");
      return false;
    }
  };

  const saveAgentStatus = (user, status, rejectionReason = "") => {
    if (!changeStatus(user, status, rejectionReason)) return false;
    const action = {
      Active: user.status === "Blocked" ? "unblocked and active" : "approved",
      Blocked: "blocked",
      Rejected: "rejected",
    }[status];
    setToastMessage(`Agent ${user.name} ${action}.`);
    return true;
  };

  const requestAgentConfirmation = (user, status) => {
    const action = status === "Rejected" ? "reject" : status === "Blocked" ? "block" : "unblock";
    setPendingAction({
      user,
      status,
      action,
      reason: "",
      title: `${action[0].toUpperCase()}${action.slice(1)} ${user.name}'s account?`,
      description: status === "Rejected"
        ? "This will reject the application. No agent account will be created."
        : status === "Blocked"
          ? "This will suspend the agent account until an administrator unblocks it."
          : "This will restore the agent account to Active.",
      confirmLabel: status === "Rejected" ? "Reject account" : status === "Blocked" ? "Block account" : "Unblock account",
    });
  };

  const confirmAgentAction = () => {
    if (!pendingAction) return;
    saveAgentStatus(pendingAction.user, pendingAction.status, pendingAction.reason);
    setPendingAction(null);
  };

  const getAgentDetailActions = (user) => {
    if (user.status === "Pending") {
      return [
        { label: "Approve", tone: "primary", onClick: () => saveAgentStatus(user, "Active") },
        { label: "Reject", tone: "danger", onClick: () => requestAgentConfirmation(user, "Rejected") },
      ];
    }
    if (user.status === "Active") {
      return [{ label: "Block", tone: "danger", onClick: () => requestAgentConfirmation(user, "Blocked") }];
    }
    if (user.status === "Blocked") {
      return [{ label: "Unblock", tone: "primary", onClick: () => requestAgentConfirmation(user, "Active") }];
    }
    return [];
  };

  const totalUsers = users.length;
  const farmers = users.filter((u) => u.role === "Farmer").length;
  const vendors = users.filter((user) => user.role === "Vendor").length;
  const agentUsers = users.filter((user) => user.role === "Agent");
  const agentAccounts = agentUsers.filter((user) =>
    ["Active", "Blocked"].includes(user.status),
  );
  const pending = users.filter((user) => user.status === "Pending" && (initialRole !== "Agent" || user.role === "Agent")).length;
  const stats = initialRole === "Agent"
    ? [
        { title: "Total Agents", value: agentAccounts.length, icon: "🧭", color: "bg-green-50 text-green-700" },
        { title: "Active Agents", value: agentUsers.filter((user) => user.status === "Active").length, icon: "✓", color: "bg-lime-50 text-lime-700" },
        { title: "Pending Verification", value: pending, icon: "⏳", color: "bg-orange-50 text-orange-700" },
        { title: "Blocked / Rejected", value: agentUsers.filter((user) => ["Blocked", "Rejected"].includes(user.status)).length, icon: "!", color: "bg-red-50 text-red-700" },
      ]
    : [
        { title: "Total Users", value: totalUsers, icon: "👥", color: "bg-green-50 text-green-700" },
        { title: "Farmers", value: farmers, icon: "🌱", color: "bg-lime-50 text-lime-700" },
        { title: "Vendors", value: vendors, icon: "🚜", color: "bg-blue-50 text-blue-700" },
        { title: "Pending Verification", value: pending, icon: "⏳", color: "bg-orange-50 text-orange-700" },
      ];

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{initialRole === "Agent" ? "Agent Management" : "User Management"}</h1>
        <p className="mt-1 text-sm text-gray-500">
          {initialRole === "Agent"
            ? "Review agent registrations, coverage areas and service activity."
            : "Manage, monitor and verify Raithanna platform users."}
        </p>
      </div>
      {statusError && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{statusError}</p>}
      {loadError && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">Could not load registered profiles: {loadError}</p>}

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.title}
            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">{stat.title}</p>
              <div className={`rounded-xl p-3 ${stat.color}`}>
                <span className="text-xl">{stat.icon}</span>
              </div>
            </div>
            <h2 className="mt-4 text-3xl font-bold text-gray-900">
              {stat.value.toLocaleString()}
            </h2>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="w-full lg:max-w-md">
            <input
              type="text"
              aria-label="Search users"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email or phone..."
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            {initialRole !== "Agent" && (
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                aria-label="Filter users by role"
                className="rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
              >
                <option value="All">All Roles</option>
                <option value="Farmer">Farmers</option>
                <option value="Vendor">Vendors</option>
                <option value="Agent">Agents</option>
                <option value="Tenant Farmer">Tenant Farmers</option>
                <option value="Landowner">Landowners</option>
              </select>
            )}

            <select
            aria-label="Filter users by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Pending">Pending</option>
              <option value="Blocked">Blocked</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* User table */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900">{initialRole === "Agent" ? "Registered Agents" : "Registered Users"}</h2>
          <span className="text-sm text-gray-500">
            {filteredUsers.length} {initialRole === "Agent" ? "agents" : "users"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[1000px] w-full text-left">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-5 py-4">User</th>
                <th className="px-5 py-4">Phone</th>
                <th className="px-5 py-4">Role</th>
                <th className="px-5 py-4">Joined</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 font-semibold text-green-700">
                        {user.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{user.name}</p>
                        <p className="text-sm text-gray-500">{user.email || "Email not provided"}</p>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4 text-sm text-gray-600">{user.phone}</td>

                  <td className="px-5 py-4">
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                      {user.role}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-sm text-gray-500">{user.date}</td>

                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        user.status === "Active"
                          ? "bg-green-100 text-green-700"
                          : user.status === "Pending"
                            ? "bg-orange-100 text-orange-700"
                            : user.status === "Rejected"
                              ? "bg-gray-100 text-gray-700"
                              : "bg-red-100 text-red-700"
                      }`}
                    >
                      {user.status}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`View ${user.name}`}
                        onClick={() => setSelectedUser(user)}
                        className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100"
                      >
                        View
                      </button>

                      {initialRole === "Agent" && user.role === "Agent" ? (
                        <>
                          {user.status === "Pending" && (
                            <>
                              <button
                                type="button"
                                aria-label={`Approve ${user.name}`}
                                onClick={() => saveAgentStatus(user, "Active")}
                                className="rounded-lg bg-green-600 px-3 py-2 text-xs font-medium text-white hover:bg-green-700"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                aria-label={`Reject ${user.name}`}
                                onClick={() => requestAgentConfirmation(user, "Rejected")}
                                className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {user.status === "Active" && (
                            <button
                              type="button"
                              aria-label={`Block ${user.name}`}
                              onClick={() => requestAgentConfirmation(user, "Blocked")}
                              className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                            >
                              Block
                            </button>
                          )}
                          {user.status === "Blocked" && (
                            <button
                              type="button"
                              aria-label={`Unblock ${user.name}`}
                              onClick={() => requestAgentConfirmation(user, "Active")}
                              className="rounded-lg border border-green-200 px-3 py-2 text-xs font-medium text-green-700 hover:bg-green-50"
                            >
                              Unblock
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          {user.status === "Pending" && (
                            <button
                              type="button"
                              aria-label={`Verify ${user.name}`}
                              onClick={() => changeStatus(user, "Active")}
                              className="rounded-lg bg-green-600 px-3 py-2 text-xs font-medium text-white hover:bg-green-700"
                            >
                              Verify
                            </button>
                          )}
                          {user.status === "Active" && (
                            <button
                              type="button"
                              aria-label={`Block ${user.name}`}
                              onClick={() => changeStatus(user, "Blocked")}
                              className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                            >
                              Block
                            </button>
                          )}
                          {user.status === "Blocked" && (
                            <button
                              type="button"
                              aria-label={`Activate ${user.name}`}
                              onClick={() => changeStatus(user, "Active")}
                              className="rounded-lg border border-green-200 px-3 py-2 text-xs font-medium text-green-700 hover:bg-green-50"
                            >
                              Activate
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredUsers.length === 0 && (
            <div className="p-10 text-center text-gray-500">
              {isLoadingUsers ? "Loading registered profiles..." : "No users found matching your filters."}
            </div>
          )}
        </div>
      </div>

      {selectedUser && (
        <AdminDetailsDialog
          title={selectedUser.name}
          subtitle={`${selectedUser.role} · ${selectedUser.accountId}`}
          status={selectedUser.status}
          actions={initialRole === "Agent" && selectedUser.role === "Agent" ? getAgentDetailActions(selectedUser) : []}
          onClose={() => setSelectedUser(null)}
          sections={
            selectedUser.applicationId
              ? [
                  {
                    title: "Agent registration details",
                    fields: [
                      ["Full name", selectedUser.name],
                      ["Email address", selectedUser.email],
                      ["Mobile number", selectedUser.phone],
                      ["Registration date", selectedUser.date],
                      ["Coverage area", selectedUser.coverageArea],
                      ["State", selectedUser.state],
                      ["District", selectedUser.district],
                      ["Mandal", selectedUser.mandal],
                      ["Village", selectedUser.village],
                      [
                        "Verification documents",
                        Array.isArray(selectedUser.documents)
                          ? selectedUser.documents.join(", ")
                          : selectedUser.documents,
                      ],
                      ...(selectedUser.rejectionReason
                        ? [["Rejection reason", selectedUser.rejectionReason]]
                        : []),
                    ],
                  },
                ]
              : selectedUser.role === "Agent"
                ? [
                    {
                      title: "Agent registration details",
                      fields: [
                        ["Full name", selectedUser.name],
                        ["Email address", selectedUser.email],
                        ["Mobile number", selectedUser.phone],
                        ["Registration date", selectedUser.date],
                        ...(selectedUser.status !== "Pending" &&
                        selectedUser.lastActive !== "Not available"
                          ? [["Last active", selectedUser.lastActive]]
                          : []),
                        ["State", selectedUser.state],
                        ["District", selectedUser.district],
                        ["Mandal", selectedUser.mandal],
                        ["Village", selectedUser.village],
                        [
                          "Coverage area",
                          selectedUser.coverageArea ||
                            selectedUser.profile.fields.find(
                              ([label]) =>
                                ["assigned service area", "coverage area"].includes(
                                  String(label).toLowerCase(),
                                ),
                            )?.[1] ||
                            [selectedUser.district, selectedUser.state]
                              .filter(Boolean)
                              .join(", "),
                        ],
                        ["Verification documents", selectedUser.documents],
                        ...selectedUser.profile.fields.filter(([label]) =>
                          ![
                            "assigned service area",
                            "coverage area",
                            "state",
                            "district",
                            "mandal",
                            "village",
                            "verification documents",
                          ].includes(String(label).toLowerCase()),
                        ),
                        ...(selectedUser.rejectionReason
                          ? [["Rejection reason", selectedUser.rejectionReason]]
                          : []),
                      ],
                    },
                  ]
              : [
                  {
                    title: "Registration and contact",
                    fields: [
                      ["Email address", selectedUser.email],
                      ["Mobile number", selectedUser.phone],
                      ["Registration date", selectedUser.date],
                      ["Last active", selectedUser.lastActive],
                      ["State", selectedUser.state],
                      ["District", selectedUser.district],
                      ["Mandal", selectedUser.mandal],
                      ["Village", selectedUser.village],
                    ],
                  },
                  {
                    title: selectedUser.profile.label,
                    fields: selectedUser.profile.fields,
                  },
                  ...(selectedUser.rejectionReason
                    ? [
                        {
                          title: "Account review",
                          fields: [["Rejection reason", selectedUser.rejectionReason]],
                        },
                      ]
                    : []),
                ]
          }
        />
      )}
      {pendingAction && (
        <AdminActionDialog
          title={pendingAction.title}
          description={pendingAction.description}
          confirmLabel={pendingAction.confirmLabel}
          tone={pendingAction.status === "Active" ? "primary" : "danger"}
          showReason={pendingAction.status === "Rejected"}
          reason={pendingAction.reason}
          onReasonChange={(reason) => setPendingAction((current) => ({ ...current, reason }))}
          onCancel={() => setPendingAction(null)}
          onConfirm={confirmAgentAction}
        />
      )}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[120] flex max-w-sm items-center gap-4 rounded-xl bg-green-800 px-4 py-3 text-sm font-medium text-white shadow-xl"
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToastMessage("")}
            className="text-lg leading-none text-white/80 hover:text-white"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}

function UserManagement({ activePage = "/admin/users", initialRole = "All" }) {
  return (
    <AdminLayout activePage={activePage}>
      <UserManagementContent initialRole={initialRole} />
    </AdminLayout>
  );
}

  return UserManagement;
})();

const AdminManagementPages = (() => {
const pageData = {
  "/admin/machinery": {
    title: "Machinery & Rentals",
    subtitle: "Manage agricultural equipment and rental requests.",
    search: "Search machinery...",
    columns: ["Equipment", "Owner", "Location", "Rent / Day", "Status"],
    rows: [
      ["Tractor", "Mahesh", "Guntur", "₹2,000", "Available"],
      ["Harvester", "Ramesh", "Ongole", "₹5,000", "Booked"],
      ["Rotavator", "Kiran", "Vijayawada", "₹1,500", "Available"],
      ["Cultivator", "Suresh", "Vinukonda", "₹1,000", "Pending"],
    ],
    filters: ["All", "Available", "Booked", "Pending"],
  },
  "/admin/storage": {
    title: "Storage Management",
    subtitle: "Manage warehouses and agricultural storage facilities.",
    search: "Search storage facilities...",
    columns: ["Facility", "Owner", "Location", "Capacity", "Status"],
    rows: [
      ["Green Warehouse", "Ravi", "Guntur", "500 Tons", "Active"],
      ["Farm Storage", "Mahesh", "Ongole", "200 Tons", "Pending"],
      ["Agri Store", "Kiran", "Vijayawada", "350 Tons", "Active"],
    ],
    filters: ["All", "Active", "Pending", "Blocked"],
  },
  "/admin/crops": {
    title: "Crop Listings",
    subtitle: "Review and manage farmer crop listings.",
    search: "Search crop listings...",
    columns: ["Crop", "Farmer", "Quantity", "Price / Unit", "Status"],
    rows: [
      ["Paddy", "Ravi Kumar", "100 Quintals", "₹2,300", "Active"],
      ["Chilli", "Lakshmi", "25 Quintals", "₹12,000", "Pending"],
      ["Cotton", "Suresh", "50 Quintals", "₹7,000", "Active"],
      ["Maize", "Anitha", "40 Quintals", "₹2,100", "Sold"],
    ],
    filters: ["All", "Active", "Pending", "Sold"],
  },
  "/admin/disease": {
    title: "Crop Disease",
    subtitle: "Review crop disease reports submitted by farmers.",
    search: "Search disease reports...",
    columns: ["Farmer", "Crop", "Disease", "Reported Date", "Status"],
    rows: [
      ["Ravi Kumar", "Paddy", "Leaf Blast", "15 Nov 2026", "Pending"],
      ["Lakshmi", "Chilli", "Leaf Curl", "16 Nov 2026", "Reviewed"],
      ["Suresh", "Cotton", "Wilt Disease", "17 Nov 2026", "Pending"],
    ],
    filters: ["All", "Pending", "Reviewed", "Resolved"],
  },
  "/admin/help-complaints": {
    title: "Help & Complaints",
    subtitle: "Review support requests and complaints submitted by platform users.",
    search: "Search help requests and complaints...",
    columns: ["Ticket", "Submitted By", "Topic", "Submitted Date", "Status"],
    rows: [],
    filters: ["All", "Open", "In Review", "Resolved"],
  },
  "/admin/enquiries": {
    title: "Enquiries & Requests",
    subtitle: "Manage farmer enquiries and service requests.",
    search: "Search enquiries...",
    columns: ["Farmer", "Request Type", "Description", "Date", "Status"],
    rows: [],
    filters: ["All", "Pending", "In Progress", "Resolved"],
  },
  "/admin/announcements": {
    title: "Announcements",
    subtitle: "Publish important updates for farmers and providers.",
    search: "Search announcements...",
    columns: ["Announcement", "Audience", "Created Date", "Status"],
    rows: [],
    filters: ["All", "Published", "Draft"],
  },
};

const statusColors = {
  Active: "bg-green-100 text-green-700",
  Available: "bg-green-100 text-green-700",
  Published: "bg-green-100 text-green-700",
  Reviewed: "bg-blue-100 text-blue-700",
  "In Progress": "bg-blue-100 text-blue-700",
  "In Review": "bg-blue-100 text-blue-700",
  Pending: "bg-orange-100 text-orange-700",
  Open: "bg-orange-100 text-orange-700",
  Booked: "bg-purple-100 text-purple-700",
  Draft: "bg-gray-100 text-gray-700",
  Blocked: "bg-red-100 text-red-700",
  Sold: "bg-gray-100 text-gray-700",
  Resolved: "bg-green-100 text-green-700",
};

function getRecordStorageKey(path) {
  if (path === "/admin/announcements") return "raithanna-admin-announcements";
  if (path === "/admin/enquiries") return "raithanna-admin-enquiries";
  if (path === "/admin/help-complaints") return "raithanna-admin-help-complaints";
  return `raithanna-admin-records:${path}`;
}

function getStoredRows(path, defaultRows) {
  const savedRows = memoryStore.getItem(getRecordStorageKey(path));
  if (!savedRows) return defaultRows;

  try {
    const parsedRows = JSON.parse(savedRows);
    if (!Array.isArray(parsedRows)) throw new Error("Saved admin records must be an array.");
    return parsedRows;
  } catch (error) {
    console.error(`Could not load saved admin records for ${path}.`, error);
    return defaultRows;
  }
}

function getSupplementalDetails(path, row, index) {
  const recordNumber = String(index + 1).padStart(3, "0");

  const detailsByPage = {
    "/admin/machinery": [
      ["Equipment ID", `EQP-${recordNumber}`],
      ["Make and model", ["Mahindra 575 DI Tractor", "John Deere 5310 Harvester", "Fieldking Rotavator", "Shaktiman Cultivator"][index % 4]],
      ["Year and condition", ["2022 · Good", "2021 · Excellent", "2023 · Very good", "2020 · Good"][index % 4]],
      ["Capacity", ["45 HP", "2 acres/hour", "6 feet working width", "9-tine implement"][index % 4]],
      ["Owner contact", ["9876543215", "9876543216", "9876543217", "9876543218"][index % 4]],
      ["Rental terms", "Operator available · Minimum 4 hours"],
    ],
    "/admin/storage": [
      ["Facility ID", `STO-${recordNumber}`],
      ["Storage type", ["Dry grain warehouse", "Multi-purpose farm storage", "Climate-controlled warehouse"][index % 3]],
      ["Handling facilities", ["Loading dock, weighing scale", "Pallets, security cameras", "Cold room, loading dock"][index % 3]],
      ["Operating hours", "Monday–Saturday, 8:00 AM–6:00 PM"],
      ["Contact", ["9876543220", "9876543221", "9876543222"][index % 3]],
      ["Inspection", row[row.length - 1] === "Pending" ? "Site inspection scheduled" : "Last inspected 10 Nov 2026"],
    ],
    "/admin/crops": [
      ["Listing ID", `CRP-${recordNumber}`],
      ["Harvest / availability", ["Ready for dispatch", "Harvest expected in 2 weeks", "Ready for dispatch", "Harvest expected in 1 week"][index % 4]],
      ["Crop grade", ["Grade A", "Grade A", "Grade B", "Grade A"][index % 4]],
      ["Minimum order", ["5 quintals", "2 quintals", "5 quintals", "1 quintal"][index % 4]],
      ["Pickup location", ["Guntur market yard", "Vinukonda collection point", "Narasaraopet market", "Ongole collection point"][index % 4]],
      ["Seller contact", ["9876543210", "9876543211", "9876543212", "9876543213"][index % 4]],
    ],
    "/admin/disease": [
      ["Report ID", `DIS-${recordNumber}`],
      ["Severity", ["Moderate", "Low", "High"][index % 3]],
      ["Symptoms observed", ["Leaf lesions and yellowing", "Curling leaves and stunted growth", "Wilting and root discoloration"][index % 3]],
      ["Assigned specialist", ["Dr. S. Rao", "Dr. K. Devi", "Dr. M. Prasad"][index % 3]],
      ["Recommended action", ["Field visit and fungicide guidance", "Monitor and submit updated photos", "Soil test and isolate affected plants"][index % 3]],
      ["Review status", row[row.length - 1]],
    ],
  };

  return detailsByPage[path] || [];
}

function Stat({ title, value, icon, color, description = "Platform demo data" }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{title}</p>
        <span className={`rounded-xl p-3 text-xl ${color}`}>{icon}</span>
      </div>
      <h2 className="mt-4 text-3xl font-bold text-gray-900">{value}</h2>
      {description && <p className="mt-2 text-xs text-gray-400">{description}</p>}
    </div>
  );
}

function FarmersPage() {
  const [farmers, setFarmers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedFarmer, setSelectedFarmer] = useState(null);

  useEffect(() => {
    let active = true;

    adminApi.getUsers()
      .then((response) => {
        if (!response?.success || !Array.isArray(response.data)) {
          throw new Error(response?.message || "The server returned an invalid user list.");
        }

        const registeredFarmers = response.data
          .filter((user) => String(user.role || "").trim().toLowerCase() === "farmer")
          .map((user) => {
            let extraData = {};
            if (user.extraDataJson) {
              try {
                const parsed = JSON.parse(user.extraDataJson);
                if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
                  extraData = parsed;
                }
              } catch (error) {
                console.error("Could not parse a farmer profile's additional details.", error);
              }
            }

            const rawStatus = String(user.status || "");
            const status = ["Blocked", "Suspended", "Banned"].includes(rawStatus)
              ? "Blocked"
              : ["Active", "Pending", "Rejected"].includes(rawStatus)
                ? rawStatus
                : "Not provided";
            const location = [
              user.village,
              user.mandal,
              user.district,
              user.state,
            ].filter(Boolean).join(", ");

            return {
              ...user,
              name: user.fullName || user.ownerName || "Unnamed farmer",
              location: location || "Not provided",
              phone: user.mobile || "Not provided",
              landSize: extraData.landSize || extraData.farmSize || extraData.landArea || "Not provided",
              status,
              extraData,
            };
          });

        if (active) {
          setFarmers(registeredFarmers);
          setLoadError("");
        }
      })
      .catch((error) => {
        console.error("Could not load registered farmer profiles.", error);
        if (active) {
          setLoadError(
            error.response?.data?.message ||
            error.message ||
            "Could not load registered farmer profiles.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredFarmers = farmers.filter((farmer) => {
    const matchesSearch = [
      farmer.name,
      farmer.email,
      farmer.phone,
      farmer.location,
      farmer.landSize,
    ].some((value) => String(value || "").toLowerCase().includes(search.toLowerCase()));
    return matchesSearch && (statusFilter === "All" || farmer.status === statusFilter);
  });

  const profileFields = (farmer) => [
    ["Full name", farmer.name],
    ["Email", farmer.email],
    ["Phone", farmer.phone],
    ["State", farmer.state],
    ["District", farmer.district],
    ["Mandal", farmer.mandal],
    ["Village", farmer.village],
    ["Land size", farmer.landSize],
    ...Object.entries(farmer.extraData).map(([key, value]) => [
      key.replace(/([a-z])([A-Z])/g, "$1 $2"),
      typeof value === "string" ? value : JSON.stringify(value),
    ]),
  ].filter(([, value]) => value && value !== "Not provided");

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Farmers</h1>
        <p className="mt-1 text-sm text-gray-500">Registered farmer profiles from the platform.</p>
      </header>

      {loadError && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          Could not load farmer profiles: {loadError}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat title="Total Profiles" value={farmers.length} icon="▤" color="bg-green-50 text-green-700" description="" />
        <Stat title="Active" value={farmers.filter((farmer) => farmer.status === "Active").length} icon="✓" color="bg-blue-50 text-blue-700" description="" />
        <Stat title="Pending" value={farmers.filter((farmer) => farmer.status === "Pending").length} icon="◷" color="bg-orange-50 text-orange-700" description="" />
        <Stat title="Filtered Results" value={filteredFarmers.length} icon="⌕" color="bg-purple-50 text-purple-700" description="" />
      </div>

      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <input
            aria-label="Search farmer profiles"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search farmer profiles..."
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600 md:max-w-md"
          />
          <select
            aria-label="Filter farmer profiles by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-xl border border-gray-200 px-4 py-3 text-sm"
          >
            {["All", "Active", "Pending", "Blocked", "Rejected", "Not provided"].map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900">Farmer Profiles</h2>
          <span className="text-sm text-gray-500">{filteredFarmers.length} profiles</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                {["Farmer", "Location", "Phone", "Land Size", "Status", "Actions"].map((column) => (
                  <th key={column} className="px-5 py-4">{column}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredFarmers.map((farmer) => (
                <tr key={farmer.id} className="hover:bg-gray-50">
                  <td className="px-5 py-4 text-sm font-semibold text-gray-900">{farmer.name}</td>
                  <td className="px-5 py-4 text-sm text-gray-700">{farmer.location}</td>
                  <td className="px-5 py-4 text-sm text-gray-700">{farmer.phone}</td>
                  <td className="px-5 py-4 text-sm text-gray-700">{farmer.landSize}</td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusColors[farmer.status] || "bg-gray-100 text-gray-700"}`}>
                      {farmer.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      aria-label={`View ${farmer.name}`}
                      onClick={() => setSelectedFarmer(farmer)}
                      className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredFarmers.length === 0 && (
            <p className="p-10 text-center text-sm text-gray-500">
              {isLoading
                ? "Loading farmer profiles..."
                : search || statusFilter !== "All"
                  ? "No farmer profiles match your filters."
                  : "No registered farmer profiles found."}
            </p>
          )}
        </div>
      </div>

      {selectedFarmer && (
        <AdminDetailsDialog
          title={selectedFarmer.name}
          subtitle={`Farmer profile · ${selectedFarmer.id}`}
          status={selectedFarmer.status}
          onClose={() => setSelectedFarmer(null)}
          sections={[{ title: "Profile details", fields: profileFields(selectedFarmer) }]}
        />
      )}
    </div>
  );
}

function ManagementTable({ path, config }) {
  const [rows, setRows] = useState(() => getStoredRows(path, config.rows));
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState(null);
  const [announcement, setAnnouncement] = useState("");
  const [audience, setAudience] = useState("All Users");
  const [actionError, setActionError] = useState("");

  const saveRows = (nextRows) => {
    try {
      memoryStore.setItem(getRecordStorageKey(path), JSON.stringify(nextRows));
      setRows(nextRows);
      setActionError("");
      return true;
    } catch (error) {
      console.error(`Could not save admin records for ${path}.`, error);
      setActionError("Your change could not be saved. Please try again.");
      return false;
    }
  };

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      const matchesSearch = row.join(" ").toLowerCase().includes(search.toLowerCase());
      const status = row[row.length - 1];
      const matchesFilter = filter === "All" || status === filter;
      return matchesSearch && matchesFilter;
    });
  }, [rows, search, filter]);

  const addAnnouncement = () => {
    if (!announcement.trim()) {
      setActionError("Enter an announcement title before saving the draft.");
      return;
    }
    const nextRows = [
      [announcement.trim(), audience, new Date().toLocaleDateString(), "Draft"],
      ...rows,
    ];
    if (saveRows(nextRows)) setAnnouncement("");
  };

  const lastColumn = config.columns.length - 1;
  const statuses = config.filters.filter((item) => item !== "All");
  const isAnnouncement = path === "/admin/announcements";
  const isEmptyPage = isAnnouncement ||
    path === "/admin/enquiries" ||
    path === "/admin/help-complaints";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{config.title}</h1>
        <p className="mt-1 text-sm text-gray-500">{config.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat title="Total Records" value={rows.length} icon="▤" color="bg-green-50 text-green-700" description={isEmptyPage ? "" : undefined} />
        <Stat title="Active / Published" value={rows.filter((r) => ["Active", "Available", "Published", "Reviewed", "Resolved"].includes(r[lastColumn])).length} icon="✓" color="bg-blue-50 text-blue-700" description={isEmptyPage ? "" : undefined} />
        <Stat title="Pending" value={rows.filter((r) => ["Pending", "Draft"].includes(r[lastColumn])).length} icon="◷" color="bg-orange-50 text-orange-700" description={isEmptyPage ? "" : undefined} />
        <Stat title="Filtered Results" value={filteredRows.length} icon="⌕" color="bg-purple-50 text-purple-700" description={isEmptyPage ? "" : undefined} />
      </div>

      {isAnnouncement && (
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-gray-900">Create Announcement</h2>
          <div className="mt-4 flex flex-col gap-3 md:flex-row">
            <input
              aria-label="Announcement title"
              value={announcement}
              onChange={(e) => setAnnouncement(e.target.value)}
              required
              placeholder="Enter announcement title..."
              className="min-w-0 flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
            />
            <select
              aria-label="Announcement audience"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              className="rounded-xl border border-gray-200 px-4 py-3 text-sm"
            >
              <option>All Users</option>
              <option>Farmers</option>
              <option>Service Providers</option>
            </select>
            <button type="button" onClick={addAnnouncement} className="rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800">
              Save Draft
            </button>
          </div>
          {actionError && <p role="alert" className="mt-3 text-sm text-red-700">{actionError}</p>}
        </div>
      )}

      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <input
            aria-label={`Search ${config.title.toLowerCase()}`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={config.search}
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600 md:max-w-md"
          />
          <select
            aria-label={`Filter ${config.title.toLowerCase()} by status`}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-xl border border-gray-200 px-4 py-3 text-sm"
          >
            {config.filters.map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900">{config.title} Records</h2>
          <span className="text-sm text-gray-500">{filteredRows.length} records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                {config.columns.map((column) => (
                  <th key={column} className="px-5 py-4">{column}</th>
                ))}
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredRows.map((row, index) => (
                <tr key={`${row[0]}-${index}`} className="hover:bg-gray-50">
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className="px-5 py-4 text-sm text-gray-700">
                      {cellIndex === 0 ? (
                        <span className="font-semibold text-gray-900">{cell}</span>
                      ) : cellIndex === lastColumn ? (
                        <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusColors[cell] || "bg-gray-100 text-gray-700"}`}>
                          {cell}
                        </span>
                      ) : cell}
                    </td>
                  ))}
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      aria-label={`View ${row[0]}`}
                      onClick={() => setSelected(row)}
                      className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100"
                    >
                      View
                    </button>
                    {statuses.length > 0 && (
                      <select
                        aria-label={`Change status for ${row[0]}`}
                        value={row[lastColumn]}
                        onChange={(e) => {
                          const originalIndex = rows.indexOf(row);
                          const nextRows = rows.map((item, i) => i === originalIndex ? [...item.slice(0, -1), e.target.value] : item);
                          saveRows(nextRows);
                        }}
                        className="ml-2 max-w-32 rounded-lg border border-gray-200 px-2 py-2 text-xs"
                      >
                        {statuses.map((status) => <option key={status}>{status}</option>)}
                      </select>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {actionError && !isAnnouncement && <p role="alert" className="px-5 py-3 text-sm text-red-700">{actionError}</p>}
          {filteredRows.length === 0 && (
            <p className="p-10 text-center text-sm text-gray-500">No records found.</p>
          )}
        </div>
      </div>

      {selected && (
        <AdminDetailsDialog
          title={selected[0]}
          subtitle={`${config.title} record`}
          status={selected[lastColumn]}
          onClose={() => setSelected(null)}
          sections={[
            {
              title: "Record fields",
              fields: config.columns.map((column, index) => [column, selected[index]]),
            },
            ...(getSupplementalDetails(path, selected, Math.max(rows.indexOf(selected), 0)).length
              ? [{
                  title: "Additional details",
                  fields: getSupplementalDetails(path, selected, Math.max(rows.indexOf(selected), 0)),
                }]
              : []),
          ]}
        />
      )}
    </div>
  );
}

const providerRecords = [];

const PROVIDER_STATUSES_KEY = "raithanna-admin-provider-statuses";

function getInitialProviders() {
  const savedStatuses = memoryStore.getItem(PROVIDER_STATUSES_KEY);
  if (!savedStatuses) return providerRecords;
  try {
    const overrides = JSON.parse(savedStatuses);
    if (!overrides || typeof overrides !== "object" || Array.isArray(overrides)) {
      throw new Error("Saved provider statuses must be an object.");
    }
    return providerRecords.map((provider) => ({
      ...provider,
      status: overrides[provider.id] || provider.status,
    }));
  } catch (error) {
    console.error("Could not load saved provider statuses.", error);
    return providerRecords;
  }
}

const providerCategoryLinks = [
  { category: "Machinery Rental", label: "Machinery & Rentals", description: "Manage equipment listings and rental availability.", path: "/admin/providers/machinery", icon: Tractor, color: "bg-green-50 text-green-700" },
  { category: "Seeds, Pesticides", label: "Seeds & Pesticides", description: "Browse seed, pesticide and agricultural input providers.", path: "/admin/providers/seeds-pesticides", icon: Sprout, color: "bg-lime-50 text-lime-700" },
  { category: "Testing", label: "Testing Services", description: "Manage soil testing and agricultural laboratory providers.", path: "/admin/providers/testing", icon: ShieldCheck, color: "bg-indigo-50 text-indigo-700" },
  { category: "Irrigation and Water Treatment", label: "Irrigation & Water Treatment", description: "Browse irrigation installation and water treatment providers.", path: "/admin/providers/irrigation", icon: Droplets, color: "bg-cyan-50 text-cyan-700" },
  { category: "Farm Labour and Manpower Providers", label: "Farm Labour", description: "Manage labour and field-service providers.", path: "/admin/providers/farm-labour", icon: Users, color: "bg-orange-50 text-orange-700" },
  { category: "Fencing Service Providers", label: "Fencing Services", description: "Browse farm fencing providers and service teams.", path: "/admin/providers/fencing", icon: Fence, color: "bg-amber-50 text-amber-700" },
  { category: "Agricultural Training and Consultation Providers", label: "Training & Consultation", description: "Browse agricultural training and skills programs.", path: "/admin/providers/training", icon: BookOpen, color: "bg-purple-50 text-purple-700" },
  { category: "Agricultural Finance and Insurance Providers", label: "Finance & Insurance", description: "Manage agricultural finance and insurance partners.", path: "/admin/providers/finance-insurance", icon: ShieldCheck, color: "bg-indigo-50 text-indigo-700" },
  { category: "Storage Providers", label: "Storage Management", description: "Review warehouses and storage facility registrations.", path: "/admin/providers/storage", icon: Warehouse, color: "bg-blue-50 text-blue-700" },
  { category: "Produce Buyer", label: "Produce Buyers", description: "Browse buyers and crop procurement offers.", path: "/admin/providers/produce-buyer", icon: Users, color: "bg-emerald-50 text-emerald-700" },
  { category: "Agriculture Expert", label: "Agricultural Experts", description: "Find crop, soil and farm advisory specialists.", path: "/admin/providers/agricultural-expert", icon: Sprout, color: "bg-lime-50 text-lime-700" },
];

function ProvidersPage({ initialCategory = "All categories" }) {
  const [providers, setProviders] = useState(getInitialProviders);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(initialCategory);
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [statusError, setStatusError] = useState("");
  const categories = [...new Set(providers.map((provider) => provider.category))];

  const filteredProviders = providers.filter((provider) => {
    const matchesSearch = Object.values(provider).join(" ").toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === "All categories" || provider.category === categoryFilter;
    const matchesStatus = statusFilter === "All statuses" || provider.status === statusFilter;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const updateProviderStatus = (id, status) => {
    const nextProviders = providers.map((provider) =>
      provider.id === id ? { ...provider, status } : provider
    );
    const overrides = Object.fromEntries(nextProviders.map((provider) => [provider.id, provider.status]));
    try {
      memoryStore.setItem(PROVIDER_STATUSES_KEY, JSON.stringify(overrides));
      setProviders(nextProviders);
      setStatusError("");
    } catch (error) {
      console.error("Could not save provider status.", error);
      setStatusError("The provider status could not be saved. Please try again.");
    }
  };

  const categoryPage = initialCategory !== "All categories";
  const providerHeading = initialCategory.endsWith("Providers")
    ? initialCategory
    : `${initialCategory} Providers`;

  return (
    <div className="space-y-6">
      <div>
        {categoryPage && (
          <a href="/admin/providers" className="mb-3 inline-flex text-sm font-medium text-green-700 hover:text-green-800">
            ← Vendor overview
          </a>
        )}
        <h1 className="text-2xl font-bold text-gray-900">{categoryPage ? providerHeading : "Vendor Overview"}</h1>
        <p className="mt-1 text-sm text-gray-500">{categoryPage ? `Browse and manage ${initialCategory.toLowerCase()} vendors.` : "Manage vendor registrations and agricultural services from one directory."}</p>
      </div>
      {statusError && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{statusError}</p>}

      {!categoryPage && (
        <section aria-label="Vendor categories" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {providerCategoryLinks.map(({ category, label, description, path, icon: Icon, color }) => (
            <a key={category} href={path} className="group flex min-h-28 items-start justify-between gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-green-200 hover:shadow-md">
              <span className="flex min-w-0 items-start gap-3">
                <span className={`shrink-0 rounded-xl p-3 ${color}`}><Icon size={20} /></span>
                <span>
                  <span className="block font-semibold text-gray-900">{label}</span>
                  <span className="mt-1 block text-xs leading-5 text-gray-500">{description}</span>
                </span>
              </span>
              <ArrowUpRight size={17} className="mt-1 shrink-0 text-green-700 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          ))}
        </section>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat title="Total Vendors" value={providers.length} icon="♧" color="bg-green-50 text-green-700" />
        <Stat title="Active Vendors" value={providers.filter((provider) => provider.status === "Active").length} icon="✓" color="bg-blue-50 text-blue-700" />
        <Stat title="Pending Review" value={providers.filter((provider) => provider.status === "Pending").length} icon="◷" color="bg-orange-50 text-orange-700" />
        <Stat title="Vendor Categories" value={categories.length} icon="⌕" color="bg-purple-50 text-purple-700" />
      </div>

      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search providers, services or locations..."
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600 lg:max-w-md"
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            {categoryPage ? (
              <span className="rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-800">{initialCategory}</span>
            ) : (
              <select
                aria-label="Filter by service category"
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                className="rounded-xl border border-gray-200 px-4 py-3 text-sm"
              >
                <option>All categories</option>
                {categories.map((category) => <option key={category}>{category}</option>)}
              </select>
            )}
            <select
              aria-label="Filter by provider status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-xl border border-gray-200 px-4 py-3 text-sm"
            >
              <option>All statuses</option>
              <option>Active</option>
              <option>Pending</option>
              <option>Blocked</option>
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 p-5">
          <div>
            <h2 className="font-semibold text-gray-900">Provider Directory</h2>
            <p className="mt-1 text-sm text-gray-500">Demo profiles across all service categories</p>
          </div>
          <span className="text-sm text-gray-500">{filteredProviders.length} providers</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                {["Provider", "Service category", "Location", "Contact", "Status", "Actions"].map((column) => (
                  <th key={column} className="px-5 py-4">{column}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredProviders.map((provider) => (
                <tr key={provider.id} className="hover:bg-gray-50">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-gray-900">{provider.name}</p>
                    <p className="mt-1 text-xs text-gray-500">{provider.business} · {provider.id}</p>
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-700">{provider.category}</td>
                  <td className="px-5 py-4 text-sm text-gray-700">{provider.location}</td>
                  <td className="px-5 py-4 text-sm text-gray-700">
                    <p>{provider.phone}</p>
                    <p className="mt-1 text-xs text-gray-500">{provider.email}</p>
                  </td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusColors[provider.status]}`}>
                      {provider.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => setSelectedProvider(provider)}
                      className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100"
                    >
                      View
                    </button>
                    <select
                      aria-label={`Change status for ${provider.name}`}
                      value={provider.status}
                      onChange={(event) => updateProviderStatus(provider.id, event.target.value)}
                      className="ml-2 max-w-32 rounded-lg border border-gray-200 px-2 py-2 text-xs"
                    >
                      {["Active", "Pending", "Blocked"].map((status) => <option key={status}>{status}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredProviders.length === 0 && (
            <p className="p-10 text-center text-sm text-gray-500">No providers found.</p>
          )}
        </div>
      </div>

      {selectedProvider && (
        <AdminDetailsDialog
          title={selectedProvider.business}
          subtitle={`${selectedProvider.name} · ${selectedProvider.id}`}
          status={selectedProvider.status}
          onClose={() => setSelectedProvider(null)}
          sections={[
            {
              title: "Provider account",
              fields: [
                ["Business name", selectedProvider.business],
                ["Provider name", selectedProvider.name],
                ["Service category", selectedProvider.category],
                ["Email", selectedProvider.email],
                ["Phone", selectedProvider.phone],
                ["Base location", selectedProvider.location],
                ["Service area", selectedProvider.serviceArea],
                ["Experience", selectedProvider.experience],
                ["Customer rating", selectedProvider.rating],
                ["Active listings / capacity", selectedProvider.listings],
                ["Joined", selectedProvider.joined],
              ],
            },
          ]}
        />
      )}
    </div>
  );
}

function ReportsPage() {
  const [reportStats, setReportStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;

    adminApi.getDashboardStats()
      .then((response) => {
        if (!response?.success || !response.data) {
          throw new Error(response?.message || "The server returned invalid report data.");
        }
        if (active) {
          setReportStats(response.data);
          setLoadError("");
        }
      })
      .catch((error) => {
        console.error("Could not load admin report statistics.", error);
        if (active) {
          setLoadError(
            error.response?.data?.message ||
            error.message ||
            "Could not load report statistics.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const stats = reportStats || {};
  const totalUsers = Number(stats.totalUsers || 0);
  const farmers = Number(stats.totalFarmers || 0);
  const providers = Number(stats.totalVendors || 0);
  const agents = Number(stats.totalAgents || 0);
  const profileGroups = [
    ["Farmers", farmers],
    ["Service Providers", providers],
    ["Agents", agents],
    ["Other Users", Math.max(totalUsers - farmers - providers - agents, 0)],
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
        <p className="mt-1 text-sm text-gray-500">Review platform activity and performance.</p>
      </div>
      {loadError && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          Could not load report statistics: {loadError}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat title="Registered Farmers" value={isLoading ? "…" : loadError ? "—" : farmers} icon="♧" color="bg-green-50 text-green-700" description="Registered farmer profiles" />
        <Stat title="Service Providers" value={isLoading ? "…" : loadError ? "—" : providers} icon="⚙" color="bg-blue-50 text-blue-700" description="Registered vendor profiles" />
        <Stat title="Crop Listings" value={isLoading ? "…" : loadError ? "—" : Number(stats.totalCropListings || 0)} icon="♧" color="bg-orange-50 text-orange-700" description="Current platform records" />
        <Stat title="Soil Test Requests" value={isLoading ? "…" : loadError ? "—" : Number(stats.totalSoilTests || 0)} icon="▤" color="bg-purple-50 text-purple-700" description="Submitted requests" />
      </div>
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-gray-900">Registered User Profiles</h2>
        <div className="mt-5 space-y-5">
          {profileGroups.map(([name, count]) => {
            const percentage = totalUsers > 0
              ? Math.round((count / totalUsers) * 100)
              : 0;
            return (
            <div key={name}>
              <div className="mb-2 flex justify-between text-sm">
                <span className="text-gray-700">{name}</span>
                <span className="font-semibold text-gray-900">
                  {isLoading ? "…" : loadError ? "—" : `${count} · ${percentage}%`}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-green-600"
                  style={{ width: `${isLoading || loadError ? 0 : percentage}%` }}
                />
              </div>
            </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const ADMIN_SETTINGS_KEY = "raithanna-admin-settings";
const defaultAdminSettings = {
  name: "Raithanna Admin",
  email: "admin@raithanna.com",
  notifications: true,
};

function getAdminSettings() {
  const savedSettings = memoryStore.getItem(ADMIN_SETTINGS_KEY);
  if (!savedSettings) return defaultAdminSettings;

  try {
    const parsedSettings = JSON.parse(savedSettings);
    return {
      ...defaultAdminSettings,
      ...parsedSettings,
    };
  } catch (error) {
    console.error("Could not load admin settings.", error);
    return defaultAdminSettings;
  }
}

function SettingsPage() {
  const [settings, setSettings] = useState(getAdminSettings);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const saveSettings = (event) => {
    event.preventDefault();
    try {
      memoryStore.setItem(ADMIN_SETTINGS_KEY, JSON.stringify(settings));
    Object.entries(settings).forEach(([k, v]) => {
      adminApi.saveSetting(k, String(v)).catch(() => {});
    });
      setSaved(true);
      setError("");
    } catch (saveError) {
      console.error("Could not save admin settings.", saveError);
      setSaved(false);
      setError("Unable to save settings. Please try again.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="mt-1 text-sm text-gray-500">Manage your administrator preferences.</p>
      </div>
      <div className="max-w-3xl rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">Admin Profile</h2>
        <form onSubmit={saveSettings} className="mt-5 space-y-4">
          <label className="block text-sm font-medium text-gray-700">
            Admin Name
            <input required value={settings.name} onChange={(e) => { setSettings({ ...settings, name: e.target.value }); setSaved(false); }} className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-green-600" />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            Email Address
            <input required type="email" value={settings.email} onChange={(e) => { setSettings({ ...settings, email: e.target.value }); setSaved(false); }} className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-green-600" />
          </label>
          <div className="flex items-center justify-between rounded-xl bg-gray-50 p-4">
            <div>
              <p className="font-medium text-gray-800">Admin Notifications</p>
              <p className="text-sm text-gray-500">Receive platform alerts.</p>
            </div>
            <input type="checkbox" checked={settings.notifications} onChange={(e) => { setSettings({ ...settings, notifications: e.target.checked }); setSaved(false); }} className="h-5 w-5 accent-green-700" />
          </div>
          <button type="submit" className="rounded-xl bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800">
            Save Settings
          </button>
          {saved && <p className="text-sm text-green-700">Settings saved on this browser.</p>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        </form>
      </div>
    </div>
  );
}

function AdminManagementPages({ activePage }) {
  let content;
  const providerCategory = providerCategoryLinks.find(({ path }) => path === activePage);

  if (activePage === "/admin/farmer-vendors") {
    content = <FarmerVendorManagement />;
  } else if (activePage === "/admin/farmers") {
    content = <FarmersPage />;
  } else if (activePage === "/admin/providers") {
    content = <ProvidersPage />;
  } else if (providerCategory) {
    content = <ProvidersPage initialCategory={providerCategory.category} />;
  } else if (activePage === "/admin/reports") {
    content = <ReportsPage />;
  } else if (activePage === "/admin/settings") {
    content = <SettingsPage />;
  } else {
    const config = pageData[activePage];
    content = config ? (
      <ManagementTable path={activePage} config={config} />
    ) : (
      <div className="rounded-2xl bg-white p-8 text-gray-600">Page not found.</div>
    );
  }

  return <AdminLayout activePage={activePage}>{content}</AdminLayout>;
}

  return AdminManagementPages;
})();

export default function AdminPage() {
  const activePage = window.location.pathname.replace(/\/+$/, '') || '/admin';

  if (activePage === '/admin/login') {
    return <AdminLogin />;
  }

  if (activePage === '/admin' || activePage === '/admin/dashboard') {
    return <AdminDashboard />;
  }

  if (activePage === '/admin/users') {
    return <UserManagement />;
  }

  if (activePage === '/admin/agents') {
    return <UserManagement activePage="/admin/agents" initialRole="Agent" />;
  }

  return <AdminManagementPages activePage={activePage} />;
}
