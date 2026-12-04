import { useState, useEffect, useCallback, useRef } from 'react';
import PageWrapper from '../components/layout/PageWrapper';
import Chip from '../components/ui/Chip';
import StatusChip from '../components/ui/StatusChip';
import Spinner from '../components/ui/Spinner';
import useToast from '../hooks/useToast';
import { getBusinessDashboard } from '../api/businessApi';
import { getAppointments } from '../api/appointmentApi';

// ── Helper: Format currency ────────────────────────────────────────────────
const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

// ── Summary Card ──────────────────────────────────────────────────────────
const SummaryCard = ({ label, value, subLabel, cardClass = 'bg-[#EFE6D8] text-[#13294B]' }) => (
  <div className={`rounded-[20px] border-[1.5px] border-[#13294B] p-5 flex flex-col justify-between gap-2 ${cardClass}`}>
    <span className="font-mono text-[28px] font-bold leading-none">{value}</span>
    <div>
      <p className="font-semibold text-sm leading-snug">{label}</p>
      {subLabel && <p className="text-xs opacity-80 mt-0.5">{subLabel}</p>}
    </div>
  </div>
);

// ── Stat Row (for breakdown table) ───────────────────────────────────────
const StatRow = ({ label, value, highlight = false }) => (
  <div
    className={`flex justify-between items-center py-2.5 border-b border-[#13294B]/15 last:border-0 ${
      highlight ? 'font-bold text-[#13294B]' : 'text-[#4A5B78]'
    }`}
  >
    <span className="text-sm">{label}</span>
    <span className="font-mono text-sm font-semibold text-[#13294B]">{value}</span>
  </div>
);

// ── Main Page ────────────────────────────────────────────────────────────
const BusinessDashboardPage = () => {
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const today = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(today);
  const [dashboardData, setDashboardData] = useState(null);
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async (date) => {
    try {
      setLoading(true);
      setError(null);
      const res = await getBusinessDashboard(date);
      if (res.success && res.data) {
        setDashboardData(res.data);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load dashboard data';
      setError(msg);
      toastRef.current.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(selectedDate);
  }, [selectedDate, loadDashboard]);

  // Fetch today's/selected date's appointment schedule non-blockingly (M11)
  useEffect(() => {
    let active = true;
    getAppointments({ date: selectedDate })
      .then((apptRes) => {
        if (active && apptRes?.success && Array.isArray(apptRes.data)) {
          setSchedule(apptRes.data);
        } else if (active) {
          setSchedule([]);
        }
      })
      .catch(() => {
        if (active) setSchedule([]);
      });
    return () => {
      active = false;
    };
  }, [selectedDate]);

  const handleDateChange = (e) => {
    setSelectedDate(e.target.value);
  };

  if (loading) {
    return (
      <PageWrapper title="Business Dashboard">
        <div className="flex flex-col items-center justify-center py-24 text-[#4A5B78]">
          <Spinner size="lg" />
          <p className="mt-4 text-sm font-medium">Loading dashboard data…</p>
        </div>
      </PageWrapper>
    );
  }

  if (error && !dashboardData) {
    return (
      <PageWrapper title="Business Dashboard">
        <div className="rounded-[22px] border-[1.5px] border-[#13294B] bg-[#F7D5BF] text-center py-12 px-6 text-[#13294B]">
          <p className="font-semibold">{error}</p>
        </div>
      </PageWrapper>
    );
  }

  const { summary, appointments, queue, topServices, date } = dashboardData || {};
  const isToday = date === today;

  return (
    <PageWrapper title="Business Dashboard">
      <div className="space-y-7">
        {/* ── Header Banner ── */}
        <div className="rounded-[24px] border-[1.5px] border-[#13294B] bg-[#13294B] text-[#F5EFE6] p-6 sm:p-7">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <Chip variant="orange">LIVE BUSINESS ANALYTICS</Chip>
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight mt-3 text-[#F5EFE6]">
                Business Overview
              </h2>
              <p className="text-[#B9D3E0] text-sm mt-1">
                {isToday ? "Today's live metrics" : `Metrics for ${date}`} · aggregated across appointments &amp; queue
              </p>
            </div>

            <div className="rounded-[18px] border-[1.5px] border-[#3B7A9E] bg-[#F5EFE6]/10 px-4 py-3 shrink-0">
              <label
                htmlFor="dashboardDate"
                className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#B9D3E0] block mb-1.5"
              >
                Select Date
              </label>
              <input
                id="dashboardDate"
                type="date"
                value={selectedDate}
                onChange={handleDateChange}
                max={today}
                className="rounded-[12px] border-[1.5px] border-[#F5EFE6]/40 bg-[#F5EFE6] px-3 py-1.5 font-mono text-sm text-[#13294B] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* ── Top Summary Cards ── */}
        <div>
          <h2 className="font-mono text-xs font-medium text-[#4A5B78] uppercase tracking-[0.14em] mb-3.5">
            At a Glance
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
            <SummaryCard
              label="Total Appointments"
              value={summary?.totalAppointments ?? 0}
              cardClass="bg-[#EFE6D8] text-[#13294B]"
            />
            <SummaryCard
              label="Completed Appts"
              value={summary?.completedAppointments ?? 0}
              cardClass="bg-[#3B7A9E] text-white"
            />
            <SummaryCard
              label="Scheduled"
              value={summary?.scheduledAppointments ?? 0}
              cardClass="bg-[#F7D5BF] text-[#13294B]"
            />
            <SummaryCard
              label="Queue Tokens"
              value={summary?.totalQueueTokens ?? 0}
              cardClass="bg-[#B9D3E0] text-[#13294B]"
            />
            <SummaryCard
              label="Active in Queue"
              value={summary?.activeQueueCount ?? 0}
              subLabel={`${summary?.waitingInQueue ?? 0} waiting`}
              cardClass="bg-[#E06D2B] text-[#13294B]"
            />
            <SummaryCard
              label="Est. Revenue"
              value={formatCurrency(summary?.estimatedRevenue ?? 0)}
              subLabel="from completed"
              cardClass="bg-[#13294B] text-[#F5EFE6]"
            />
          </div>
        </div>

        {/* ── Breakdown: Appointments + Queue ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Appointments Breakdown */}
          <div className="rounded-[22px] border-[1.5px] border-[#13294B] bg-[#EFE6D8] p-6">
            <h3 className="font-bold text-[#13294B] text-base mb-4">
              Appointments Breakdown
            </h3>
            <StatRow label="Total" value={appointments?.total ?? 0} highlight />
            <StatRow label="Completed" value={appointments?.completed ?? 0} />
            <StatRow label="Scheduled (upcoming)" value={appointments?.scheduled ?? 0} />
            <StatRow label="Cancelled" value={appointments?.cancelled ?? 0} />
            <StatRow label="No-show" value={appointments?.noShow ?? 0} />
          </div>

          {/* Queue Breakdown */}
          <div className="rounded-[22px] border-[1.5px] border-[#13294B] bg-[#EFE6D8] p-6">
            <h3 className="font-bold text-[#13294B] text-base mb-4">
              Walk-in Queue Breakdown
            </h3>
            <StatRow label="Total tokens issued" value={queue?.total ?? 0} highlight />
            <StatRow label="Waiting" value={queue?.waiting ?? 0} />
            <StatRow label="Called" value={queue?.called ?? 0} />
            <StatRow label="In-service" value={queue?.inService ?? 0} />
            <StatRow label="Completed" value={queue?.completed ?? 0} />
            <StatRow label="Cancelled" value={queue?.cancelled ?? 0} />
            <StatRow label="No-show" value={queue?.noShow ?? 0} />
          </div>
        </div>

        {/* ── Top Services ── */}
        <div className="rounded-[22px] border-[1.5px] border-[#13294B] bg-[#EFE6D8] p-6">
          <h3 className="font-bold text-[#13294B] text-base mb-4">
            Top Services Today (by appointment count)
          </h3>
          {!topServices || topServices.length === 0 ? (
            <div className="text-center py-8 text-[#4A5B78]">
              <p className="text-sm">No appointment data for this date.</p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {topServices.map((svc, idx) => {
                const maxCount = topServices[0]?.count || 1;
                const pct = Math.round((svc.count / maxCount) * 100);
                return (
                  <div key={svc.serviceId || idx}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-semibold text-[#13294B]">
                        #{idx + 1} {svc.name}
                      </span>
                      <span className="font-mono text-[#4A5B78] font-medium">
                        {svc.count} appts
                      </span>
                    </div>
                    <div className="w-full bg-[#F5EFE6] border border-[#13294B] rounded-full h-3 overflow-hidden">
                      <div
                        className="bg-[#E06D2B] h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Today's Schedule ── */}
        <div className="rounded-[22px] border-[1.5px] border-[#13294B] bg-[#EFE6D8] p-6">
          <h3 className="font-bold text-[#13294B] text-base mb-4">
            {isToday ? "Today's Schedule" : `Schedule for ${date}`}
          </h3>
          {schedule.length === 0 ? (
            <p className="text-sm text-[#4A5B78] text-center py-6">
              No scheduled appointments for {isToday ? 'today' : date}.
            </p>
          ) : (
            <div className="divide-y divide-[#13294B]/15">
              {schedule.map((appt) => (
                <div key={appt._id} className="py-3 flex items-center justify-between gap-4 text-sm">
                  <div>
                    <p className="font-semibold text-[#13294B]">
                      <span className="font-mono">{appt.startTime} – {appt.endTime}</span> · {appt.serviceId?.name || 'Service'}
                    </p>
                    <p className="text-xs text-[#4A5B78] mt-0.5">
                      Customer: {appt.customerId?.name || 'Guest'} · Staff: {appt.staffId?.name || 'Assigned'}
                    </p>
                  </div>
                  <StatusChip status={appt.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Empty State Note ── */}
        {summary?.totalAppointments === 0 && summary?.totalQueueTokens === 0 && (
          <div className="rounded-[18px] border-[1.5px] border-[#13294B] bg-[#B9D3E0]/45 p-5 text-[#13294B] text-sm text-center">
            <p className="font-semibold mb-1">No activity recorded for {isToday ? 'today' : date}</p>
            <p className="text-[#4A5B78]">
              Summary cards will populate as appointments are booked and tokens are issued.
            </p>
          </div>
        )}
      </div>
    </PageWrapper>
  );
};

export default BusinessDashboardPage;

