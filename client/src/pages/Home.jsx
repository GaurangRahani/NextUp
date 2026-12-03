import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';
import Chip from '../components/ui/Chip';
import useAuth from '../hooks/useAuth';
import { getDefaultBusiness } from '../api/businessApi';
import { queueApi } from '../api/queueApi';

const padToken = (num) => {
  const n = Number(num);
  if (Number.isNaN(n) || n <= 0) return '01';
  return n < 10 ? `0${n}` : String(n);
};

const features = [
  {
    title: 'Book Appointments',
    description: 'Choose a service, staff and an available slot.',
    circleClass: 'bg-[#3B7A9E] text-[#FFFFFF]',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="18" rx="3" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
  },
  {
    title: 'Take a Token',
    description: 'Get your place in line, instantly.',
    circleClass: 'bg-[#E06D2B] text-[#13294B]',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1a2 2 0 0 0 0 4v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1a2 2 0 0 0 0-4V9z" />
        <line x1="12" y1="7" x2="12" y2="17" strokeDasharray="2 2" />
      </svg>
    ),
  },
  {
    title: 'Live Queue Updates',
    description: 'Track your position in real time.',
    circleClass: 'bg-[#B9D3E0] text-[#13294B]',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    title: 'Less Waiting',
    description: 'More time for what matters.',
    circleClass: 'bg-[#13294B] text-[#F5EFE6]',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <polyline points="12 7 12 12 15 14" />
      </svg>
    ),
  },
];

const Home = () => {
  const { isAuthenticated } = useAuth();

  const [businessName, setBusinessName] = useState('Apex Salon & Spa');
  const [nowServing, setNowServing] = useState('07');
  const [upNext, setUpNext] = useState(['08', '09', '10']);

  useEffect(() => {
    let active = true;
    const loadLiveBoard = async () => {
      try {
        const bizRes = await getDefaultBusiness();
        const biz = bizRes?.data;
        if (!active || !biz?._id) return;

        setBusinessName(biz.name || 'Apex Salon & Spa');
        const qRes = await queueApi.getTodayQueue(biz._id);
        const tokens = qRes?.data || [];
        const live = tokens.filter((t) =>
          ['in-service', 'called', 'waiting'].includes(t.status)
        );
        if (!active || live.length === 0) return;

        const current =
          live.find((t) => t.status === 'in-service') ||
          live.find((t) => t.status === 'called') ||
          live[0];

        const currentNum = Number(current.tokenNumber);
        setNowServing(padToken(currentNum));

        const remaining = live
          .filter((t) => t._id !== current._id)
          .slice(0, 3)
          .map((t) => padToken(t.tokenNumber));

        const filled = [...remaining];
        let nextNum = currentNum + 1;
        while (filled.length < 3) {
          const candidate = padToken(nextNum);
          if (!filled.includes(candidate)) filled.push(candidate);
          nextNum += 1;
        }
        setUpNext(filled);
      } catch {
        // Keep clean preview numbers when offline or sleeping
      }
    };

    loadLiveBoard();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F5EFE6] text-[#13294B]">
      {/* Clean Top Bar: Logo left, Sign in & Sign up split buttons right */}
      <header className="w-full border-b-[1.5px] border-[#13294B] bg-[#F5EFE6]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 h-[76px] flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3">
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
            <span className="text-[26px] font-semibold tracking-[-0.02em] text-[#13294B]">
              NextUp
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <Link to="/walk-in">
                  <Button variant="light" size="sm">
                    Take a token
                  </Button>
                </Link>
                <Link to="/dashboard">
                  <Button variant="primary" size="sm">
                    Go to Dashboard
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="light" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    Sign up
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col">
        <section className="max-w-[1200px] w-full mx-auto px-4 sm:px-8 py-10 sm:py-14 lg:py-16 grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] items-center gap-10 lg:gap-12">
          {/* Left Hero Copy */}
          <div>
            <Chip variant="slate">QUEUE &amp; APPOINTMENT MANAGEMENT</Chip>

            <h1 className="mt-5 text-[46px] sm:text-[62px] lg:text-[72px] font-bold leading-[1.02] tracking-[-0.03em] text-[#13294B]">
              <span className="block">Skip the wait.</span>
              <span className="mt-1 inline-flex flex-wrap items-center gap-x-3 gap-y-2">
                <span>Keep your</span>
                <span className="inline-block -rotate-2 rounded-[18px] border-[1.5px] border-[#13294B] bg-[#E06D2B] px-4 py-1 text-[#13294B] shadow-[4px_4px_0_#13294B]">
                  turn.
                </span>
              </span>
            </h1>

            <p className="mt-6 text-[17px] sm:text-[19px] leading-[1.45] text-[#4A5B78] max-w-[500px]">
              Book appointments or take a walk-in token, and manage your queue, all in one place. Simple, fast and hassle-free.
            </p>

            {/* Two individual CTA buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              {isAuthenticated ? (
                <>
                  <Link to="/dashboard">
                    <Button variant="primary" size="lg">
                      Go to Dashboard →
                    </Button>
                  </Link>
                  <Link to="/walk-in">
                    <Button variant="default" size="lg">
                      Take a token
                    </Button>
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/register">
                    <Button variant="primary" size="lg">
                      Sign up →
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button variant="default" size="lg">
                      Sign in
                    </Button>
                  </Link>
                  <Link
                    to="/walk-in"
                    className="nu-btn-ghost px-4 py-2.5 text-[15px] font-semibold text-[#13294B]"
                  >
                    Take a token →
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Right Hero Illustration: Live Queue Board + Booked Card on Counter */}
          <div className="relative mx-auto w-full max-w-[470px] pt-4 pb-2">
            {/* Soft blue-tint circle backdrop */}
            <div
              className="mx-auto relative flex flex-col items-center justify-end min-h-[320px] sm:min-h-[340px]"
              aria-label="Live queue board preview"
            >
              <span
                className="absolute top-8 right-10 h-[210px] w-[210px] rounded-full bg-[#B9D3E0] border-[1.5px] border-[#13294B]"
                aria-hidden="true"
              />

              {/* Stand pole */}
              <span
                className="absolute bottom-[22px] right-[122px] h-[110px] w-[14px] bg-[#13294B]"
                aria-hidden="true"
              />

              {/* Navy Live Board */}
              <div className="relative z-10 w-full max-w-[360px] ml-auto -rotate-2 rounded-[22px] border-[1.5px] border-[#13294B] bg-[#13294B] text-[#F5EFE6] p-5 shadow-[6px_6px_0_#E06D2B]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#F5EFE6]/75">
                    NOW SERVING
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#B9D3E0] truncate max-w-[170px]">
                    {businessName}
                  </span>
                </div>

                <div className="mt-2 flex items-center justify-between gap-4">
                  <span className="font-mono text-[64px] font-medium leading-none tracking-[-0.04em] text-[#E06D2B]">
                    {nowServing}
                  </span>

                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#F5EFE6]/75 mb-2">
                      NEXT
                    </p>
                    <div className="flex items-center gap-2">
                      {upNext.map((num) => (
                        <span
                          key={num}
                          className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-full border-[1.5px] border-[#4A5B78] font-mono text-[13px] font-medium text-[#F5EFE6]"
                        >
                          {num}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Overlapping Cream Confirmation Card */}
              <div className="relative z-20 -mt-5 mr-auto ml-1 sm:ml-0 w-[275px] rotate-1 rounded-[20px] border-[1.5px] border-[#13294B] bg-[#EFE6D8] p-4 text-[#13294B] shadow-[5px_5px_0_#13294B]">
                <Chip variant="slate" className="text-[11px]">
                  BOOKED
                </Chip>
                <p className="mt-2.5 text-[18px] font-semibold leading-snug text-[#13294B]">
                  Appointment confirmed
                </p>
                <div className="mt-2 flex items-center gap-2 font-mono text-[12px] text-[#4A5B78]">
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
                    <rect x="3" y="4" width="18" height="18" rx="3" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  <span>Real-time slot locked</span>
                </div>
              </div>

              {/* Plant pot + Counter Shelf */}
              <div className="relative z-10 w-full mt-3 flex items-end justify-end pr-6" aria-hidden="true">
                <svg
                  width="54"
                  height="64"
                  viewBox="0 0 54 64"
                  fill="none"
                  className="-mb-[1.5px]"
                >
                  <path
                    d="M27 36 C27 20, 14 14, 14 26 C14 34, 23 36, 27 36 Z"
                    fill="#3B7A9E"
                    stroke="#13294B"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M27 36 C27 14, 34 6, 36 18 C37 26, 31 34, 27 36 Z"
                    fill="#3B7A9E"
                    stroke="#13294B"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M27 36 C31 24, 43 22, 42 32 C41 38, 32 38, 27 36 Z"
                    fill="#B9D3E0"
                    stroke="#13294B"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M14 36 H40 L36 62 H18 Z"
                    fill="#13294B"
                    stroke="#13294B"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>
              <div
                className="relative z-10 w-full h-[22px] rounded-full border-[1.5px] border-[#13294B] bg-[#EFE6D8]"
                aria-hidden="true"
              />
            </div>
          </div>
        </section>

        {/* Bottom Feature Band */}
        <section className="mt-auto border-t-[1.5px] border-[#13294B] bg-[#EFE6D8] py-10 sm:py-12">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
            <h2 className="text-center text-[24px] sm:text-[30px] font-semibold tracking-[-0.02em] text-[#13294B]">
              Built for businesses. Designed for people.
            </h2>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {features.map((feat) => (
                <div key={feat.title} className="flex items-start gap-3.5">
                  <span
                    className={`inline-flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#13294B] ${feat.circleClass}`}
                  >
                    {feat.icon}
                  </span>
                  <div>
                    <h3 className="text-[16px] font-semibold text-[#13294B] leading-snug">
                      {feat.title}
                    </h3>
                    <p className="mt-0.5 text-sm text-[#4A5B78] leading-snug">
                      {feat.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Home;
