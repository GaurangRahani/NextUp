import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import { getDefaultBusiness } from '../../api/businessApi';
import { queueApi } from '../../api/queueApi';

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const formatTokenTwoDigit = (num) => {
  if (num === null || num === undefined || num === '') return '--';
  const n = Number(num);
  if (Number.isNaN(n)) return '--';
  return n < 10 ? `0${n}` : String(n);
};

const LogoMark = () => (
  <span className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[12px] bg-[#3B7A9E] border-[1.5px] border-[#13294B]">
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="6 17 11 12 6 7" />
      <polyline points="13 17 18 12 13 7" />
    </svg>
  </span>
);

const AppShell = ({ children }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [nowServing, setNowServing] = useState(null);

  const isLanding = ['/', '/login', '/register'].includes(location.pathname);

  const loadNowServing = useCallback(async () => {
    if (isLanding) return;
    // Unlinked admin should not inherit the demo salon's queue counter
    if (user?.role === 'admin' && !user?.businessId) {
      setNowServing(null);
      return;
    }
    try {
      let businessId = user?.businessId;
      if (!businessId) {
        const bizRes = await getDefaultBusiness();
        businessId = bizRes?.data?._id;
      }
      if (!businessId) return;

      const queueRes = await queueApi.getTodayQueue(businessId);
      const tokens = queueRes?.data || [];
      const active =
        tokens.find((t) => t.status === 'in-service') ||
        tokens.find((t) => t.status === 'called') ||
        tokens.find((t) => t.status === 'waiting') ||
        tokens[tokens.length - 1];

      if (active?.tokenNumber) {
        setNowServing(active.tokenNumber);
      } else {
        setNowServing(null);
      }
    } catch {
      // Keep previous value silently if backend is unreachable
    }
  }, [isLanding, user?.businessId, user?.role]);

  useEffect(() => {
    loadNowServing();
    const timer = setInterval(loadNowServing, 20000);
    return () => clearInterval(timer);
  }, [loadNowServing]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    toast.info('Logged out successfully');
    navigate('/login');
  };

  const rawNavItems = [
    ...(isAuthenticated
      ? [
          { label: 'Dashboard', to: '/dashboard', match: ['/dashboard'] },
          ...(user?.role === 'customer'
            ? [{ label: 'Book a slot', to: '/book', match: ['/book'] }]
            : []),
          { label: 'Appointments', to: '/appointments', match: ['/appointments'] },
        ]
      : []),
    ...(!isAuthenticated || user?.role === 'customer'
      ? [{ label: 'Take a token', to: '/walk-in', match: ['/walk-in', '/kiosk'] }]
      : []),
    ...(isAuthenticated && (user?.role === 'staff' || user?.role === 'admin')
      ? [{ label: 'Queue desk', to: '/queue', match: ['/queue'] }]
      : []),
    ...(isAuthenticated && user?.role === 'admin'
      ? [
          { label: 'Analytics', to: '/business-dashboard', match: ['/business-dashboard'] },
          { label: 'Business', to: '/business/profile', match: ['/business/profile'] },
          { label: 'Services', to: '/services', match: ['/services'] },
          { label: 'Staff', to: '/staff', match: ['/staff'] },
        ]
      : []),
  ];

  const navItems = rawNavItems.map((item, idx) => ({
    ...item,
    num: String(idx + 1).padStart(2, '0'),
  }));

  const isNavActive = (item) => item.match.includes(location.pathname);

  if (isLanding) {
    return (
      <div className="min-h-screen bg-[#F5EFE6] text-[#13294B]">
        {children}
      </div>
    );
  }

  const renderSidebarContent = (compact = false) => (
    <div className="flex h-full flex-col">
      {/* Brand + Desktop Collapse Toggle */}
      <div
        className={`flex items-center mb-5 ${
          compact ? 'flex-col gap-2.5' : 'justify-between gap-2'
        }`}
      >
        <Link
          to={isAuthenticated ? '/dashboard' : '/'}
          title="NextUp Dashboard"
          className="flex items-center gap-3 rounded-[14px] focus-visible:outline-[#3B7A9E]"
        >
          <LogoMark />
          {!compact && (
            <span className="text-[26px] font-semibold leading-none tracking-[-0.02em] text-[#F5EFE6]">
              NextUp
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={() => setSidebarCollapsed((prev) => !prev)}
          aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
          title={compact ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden min-[901px]:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#4A5B78] text-[#F5EFE6] hover:border-[#3B7A9E] hover:bg-[#3B7A9E] hover:text-[#FFFFFF] transition-colors cursor-pointer"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {compact ? (
              <>
                <polyline points="13 17 18 12 13 7" />
                <polyline points="6 17 11 12 6 7" />
              </>
            ) : (
              <>
                <polyline points="11 17 6 12 11 7" />
                <polyline points="18 17 13 12 18 7" />
              </>
            )}
          </svg>
        </button>
      </div>

      {/* Nav caption */}
      {!compact && (
        <p className="px-3 mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#F5EFE6]/70">
          NAVIGATE
        </p>
      )}

      {/* Nav items */}
      <nav
        aria-label="Primary navigation"
        className="space-y-1 overflow-y-auto overflow-x-hidden pr-0.5 [scrollbar-width:thin] [scrollbar-color:#3B7A9E_transparent]"
      >
        {navItems.map((item) => {
          const active = isNavActive(item);
          return (
            <Link
              key={item.to}
              to={item.to}
              title={item.label}
              aria-label={item.label}
              className={`flex items-center rounded-full border-[1.5px] text-[15px] font-medium transition-colors duration-150 ${
                compact
                  ? 'justify-center h-[42px] w-[42px] mx-auto px-0'
                  : 'gap-[12px] px-[12px] py-[8px]'
              } ${
                active
                  ? 'bg-[#3B7A9E] border-[#3B7A9E] text-[#FFFFFF]'
                  : 'border-transparent text-[#F5EFE6] hover:border-[#3B7A9E]'
              }`}
            >
              <span
                className={`inline-flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-full border-[1.5px] font-mono text-[12px] leading-none ${
                  active
                    ? 'border-[#FFFFFF]/80 text-[#FFFFFF]'
                    : 'border-[#4A5B78] text-[#F5EFE6]'
                }`}
              >
                {item.num}
              </span>
              {!compact && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Bottom section: NOW SERVING + User chip */}
      <div className="mt-auto pt-3 space-y-2.5">
        <div
          className={`rounded-[20px] bg-[#E06D2B] text-[#13294B] ${
            compact ? 'px-2 py-2.5 text-center' : 'px-[16px] py-[12px]'
          }`}
        >
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#13294B]">
            {compact ? 'SERV' : 'NOW SERVING'}
          </p>
          <p
            className={`mt-0.5 font-mono font-medium leading-none tracking-[-0.04em] text-[#13294B] ${
              compact ? 'text-[22px]' : 'text-[36px]'
            }`}
          >
            {formatTokenTwoDigit(nowServing)}
          </p>
        </div>

        {isAuthenticated ? (
          compact ? (
            <div className="flex flex-col items-center gap-2 rounded-[20px] border-[1.5px] border-[#4A5B78] py-2">
              <span
                title={`${user?.name || 'User'} (${user?.role || 'CUSTOMER'})`}
                className="inline-flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full bg-[#B9D3E0] text-[#13294B] font-semibold text-xs"
              >
                {getInitials(user?.name)}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#4A5B78] text-[#F5EFE6] hover:border-[#3B7A9E] hover:bg-[#3B7A9E] hover:text-[#FFFFFF] transition-colors cursor-pointer"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-full border-[1.5px] border-[#4A5B78] p-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-[#B9D3E0] text-[#13294B] font-semibold text-sm">
                  {getInitials(user?.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#F5EFE6] leading-tight">
                    {user?.name || 'User'}
                  </p>
                  <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#F5EFE6]/75 leading-tight mt-0.5">
                    {user?.role || 'CUSTOMER'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#4A5B78] text-[#F5EFE6] hover:border-[#3B7A9E] hover:bg-[#3B7A9E] hover:text-[#FFFFFF] transition-colors cursor-pointer"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </button>
            </div>
          )
        ) : compact ? (
          <Link
            to="/login"
            title="Sign in"
            aria-label="Sign in"
            className="flex h-10 w-10 mx-auto items-center justify-center rounded-full border-[1.5px] border-[#4A5B78] text-xs font-semibold text-[#F5EFE6] hover:border-[#3B7A9E]"
          >
            In
          </Link>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/login"
              className="inline-flex items-center justify-center rounded-full border-[1.5px] border-[#4A5B78] px-3 py-2 text-xs font-semibold text-[#F5EFE6] hover:border-[#3B7A9E] transition-colors"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center justify-center rounded-full border-[1.5px] border-[#13294B] bg-[#E06D2B] px-3 py-2 text-xs font-semibold text-[#13294B] hover:bg-[#F7D5BF] transition-colors"
            >
              Register
            </Link>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col min-[901px]:flex-row bg-[#F5EFE6] text-[#13294B]">
      {/* Desktop Fixed Collapsible Sidebar */}
      <aside
        className={`hidden min-[901px]:flex shrink-0 flex-col bg-[#13294B] text-[#F5EFE6] py-[20px] sticky top-0 h-screen transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[84px] px-[10px]' : 'w-[264px] px-[18px]'
        }`}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Top Bar (<900px) */}
      <header className="flex min-[901px]:hidden items-center justify-between bg-[#13294B] text-[#F5EFE6] px-4 py-3 border-b-[1.5px] border-[#13294B] sticky top-0 z-30">
        <Link to="/" className="flex items-center gap-2.5">
          <LogoMark />
          <span className="text-[22px] font-semibold tracking-[-0.02em] text-[#F5EFE6]">
            NextUp
          </span>
        </Link>

        <div className="flex items-center gap-2.5">
          <span className="rounded-full bg-[#E06D2B] px-3 py-1 font-mono text-xs font-medium text-[#13294B]">
            SERVING {formatTokenTwoDigit(nowServing)}
          </span>
          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={drawerOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border-[1.5px] border-[#4A5B78] text-[#F5EFE6] hover:border-[#3B7A9E] cursor-pointer"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {drawerOpen ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </>
              ) : (
                <>
                  <line x1="3" y1="7" x2="21" y2="7" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="17" x2="21" y2="17" />
                </>
              )}
            </svg>
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex min-[901px]:hidden">
          <div
            className="fixed inset-0 bg-[#13294B]/60"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-[264px] max-w-[85vw] bg-[#13294B] text-[#F5EFE6] px-[18px] py-[26px] h-full overflow-y-auto">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col bg-[#F5EFE6] px-4 py-6 sm:px-6 min-[901px]:px-[40px] min-[901px]:pt-[30px] min-[901px]:pb-[40px]">
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
};

export default AppShell;
