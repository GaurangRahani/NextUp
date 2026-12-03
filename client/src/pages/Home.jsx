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
    description: 'Pick a service, staff & free slot.',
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

  const [businessName, setBusinessName] = useState('Your Business');
  const [nowServing, setNowServing] = useState('--');
  const [upNext, setUpNext] = useState(['--', '--', '--']);

  useEffect(() => {
    let active = true;
    const loadLiveBoard = async () => {
      try {
        const bizRes = await getDefaultBusiness();
        const biz = bizRes?.data;
        if (!active || !biz?._id) return;

        setBusinessName(biz.name || 'Your Business');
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
      {/* Brand + 3 action buttons on one line, no divider border */}
      <div className="max-w-[1240px] w-full mx-auto px-4 sm:px-8 pt-5 pb-1 flex flex-wrap items-center justify-between gap-4">
        <Link to="/" className="inline-flex items-center gap-3">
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

        <div className="flex flex-wrap items-center gap-3">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard">
                <Button variant="primary" size="sm">
                  Go to Dashboard
                </Button>
              </Link>
              <Link to="/walk-in">
                <Button variant="secondary" size="sm">
                  Take a token →
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Sign up
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="default" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link to="/walk-in">
                <Button variant="secondary" size="sm">
                  Take a token →
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Hero Section — compact vertical spacing so entire landing fits cleanly */}
      <main className="flex-1 flex flex-col justify-between">
        <section className="max-w-[1240px] w-full mx-auto px-4 sm:px-8 my-auto py-4 sm:py-6 grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] items-center gap-8 lg:gap-10">
          {/* Left Hero Copy */}
          <div>
            <Chip variant="slate">QUEUE &amp; APPOINTMENT MANAGEMENT</Chip>

            <h1 className="mt-4 text-[44px] sm:text-[56px] lg:text-[66px] font-bold leading-[1.02] tracking-[-0.03em] text-[#13294B]">
              <span className="block">Skip the wait.</span>
              <span className="mt-1 inline-flex flex-wrap items-center gap-x-3 gap-y-2">
                <span>Keep your</span>
                <span className="inline-block -rotate-2 rounded-[18px] border-[1.5px] border-[#13294B] bg-[#E06D2B] px-4 py-1 text-[#13294B] shadow-[4px_4px_0_#13294B]">
                  turn.
                </span>
              </span>
            </h1>

            <p className="mt-5 text-[17px] sm:text-[18px] leading-[1.45] text-[#4A5B78] max-w-[500px]">
              Book appointments or take a walk-in token, and manage your queue, all in one place. Simple, fast and hassle-free.
            </p>
          </div>

          {/* Right Hero Illustration: Live Queue Board + Booked Card on Counter */}
          <div className="relative mx-auto w-full max-w-[450px]">
            <div
              className="mx-auto relative flex flex-col items-center justify-end min-h-[265px] sm:min-h-[285px]"
              aria-label="Live queue board preview"
            >
              <span
                className="absolute top-5 right-10 h-[185px] w-[185px] rounded-full bg-[#B9D3E0] border-[1.5px] border-[#13294B]"
                aria-hidden="true"
              />

              {/* Stand pole */}
              <span
                className="absolute bottom-[18px] right-[118px] h-[95px] w-[14px] bg-[#13294B]"
                aria-hidden="true"
              />

              {/* Navy Live Board */}
              <div className="relative z-10 w-full max-w-[345px] ml-auto -rotate-2 rounded-[22px] border-[1.5px] border-[#13294B] bg-[#13294B] text-[#F5EFE6] p-4 sm:p-5 shadow-[6px_6px_0_#E06D2B]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#F5EFE6]/75">
                    NOW SERVING
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#B9D3E0] truncate max-w-[170px]">
                    {businessName}
                  </span>
                </div>

                <div className="mt-2 flex items-center justify-between gap-4">
                  <span className="font-mono text-[56px] font-medium leading-none tracking-[-0.04em] text-[#E06D2B]">
                    {nowServing}
                  </span>

                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#F5EFE6]/75 mb-1.5">
                      NEXT
                    </p>
                    <div className="flex items-center gap-2">
                      {upNext.map((num, idx) => (
                        <span
                          key={`${num}-${idx}`}
                          className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-full border-[1.5px] border-[#4A5B78] font-mono text-[13px] font-medium text-[#F5EFE6]"
                        >
                          {num}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Overlapping Cream Confirmation Card */}
              <div className="relative z-20 -mt-5 mr-auto ml-1 sm:ml-0 w-[265px] rotate-1 rounded-[20px] border-[1.5px] border-[#13294B] bg-[#EFE6D8] p-3.5 text-[#13294B] shadow-[5px_5px_0_#13294B]">
                <Chip variant="slate" className="text-[11px]">
                  BOOKED
                </Chip>
                <p className="mt-2 text-[17px] font-semibold leading-snug text-[#13294B]">
                  Appointment confirmed
                </p>
                <div className="mt-1.5 flex items-center gap-2 font-mono text-[12px] text-[#4A5B78]">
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
              <div className="relative z-10 w-full mt-2 flex items-end justify-end pr-6" aria-hidden="true">
                <svg
                  width="48"
                  height="56"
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
                className="relative z-10 w-full h-[20px] rounded-full border-[1.5px] border-[#13294B] bg-[#EFE6D8]"
                aria-hidden="true"
              />
            </div>
          </div>
        </section>

        {/* Bottom Feature Band */}
        <section className="border-t-[1.5px] border-[#13294B] bg-[#EFE6D8] py-6 sm:py-8">
          <div className="max-w-[1240px] mx-auto px-4 sm:px-8">
            <h2 className="text-center text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[#13294B]">
              Built for businesses. Designed for people.
            </h2>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {features.map((feat) => (
                <div key={feat.title} className="flex items-start gap-3">
                  <span
                    className={`inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#13294B] ${feat.circleClass}`}
                  >
                    {feat.icon}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[15.5px] font-semibold text-[#13294B] leading-snug">
                      {feat.title}
                    </h3>
                    <p className="mt-0.5 text-[13.5px] text-[#4A5B78] leading-snug lg:whitespace-nowrap">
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
