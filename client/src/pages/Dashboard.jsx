import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageWrapper from '../components/layout/PageWrapper';
import Button from '../components/ui/Button';
import Chip from '../components/ui/Chip';
import Ticket, { TicketPerforation } from '../components/ui/Ticket';
import DonutRing from '../components/ui/DonutRing';
import DayStrip from '../components/ui/DayStrip';
import Timeline from '../components/ui/Timeline';
import Toggle from '../components/ui/Toggle';
import Spinner from '../components/ui/Spinner';
import useAuth from '../hooks/useAuth';
import { getAppointments } from '../api/appointmentApi';
import { getDefaultBusiness, getCurrentBusiness } from '../api/businessApi';
import { queueApi } from '../api/queueApi';

const formatShortDate = (isoDate) => {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(d);
};

const formatRelativeTime = (isoStr) => {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const todayStr = new Date().toISOString().split('T')[0];
  const datePart = d.toISOString().split('T')[0];
  const timePart = d.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  if (datePart === todayStr) return `Today, ${timePart}`;
  return `${formatShortDate(d)}, ${timePart}`;
};

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [queueInfo, setQueueInfo] = useState({
    position: 0,
    estimatedWaitMinutes: 0,
    totalActive: 0,
    tokenNumber: null,
  });
  const [loading, setLoading] = useState(true);

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [selectedDay, setSelectedDay] = useState(todayStr);

  // Notification preferences (visual interactive state)
  const [notifPrefs, setNotifPrefs] = useState({
    emailConfirmations: true,
    reminder24h: false,
    callAlertNext: true,
  });

  const firstName = useMemo(() => {
    const raw = (user?.name || 'there').trim();
    return raw.split(/\s+/)[0];
  }, [user?.name]);

  const isUnlinkedAdmin = user?.role === 'admin' && !user?.businessId;

  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const [apptRes, bizRes] = await Promise.allSettled([
        isUnlinkedAdmin
          ? Promise.resolve({ success: true, data: [] })
          : getAppointments({}),
        isUnlinkedAdmin
          ? Promise.resolve({ success: false, data: null })
          : user?.businessId
          ? getCurrentBusiness()
          : getDefaultBusiness(),
      ]);

      if (apptRes.status === 'fulfilled' && apptRes.value?.success) {
        setAppointments(apptRes.value.data || []);
      }

      const businessId = isUnlinkedAdmin
        ? null
        : bizRes.status === 'fulfilled'
        ? bizRes.value?.data?._id
        : user?.businessId;

      if (businessId) {
        const qRes = await queueApi.getTodayQueue(businessId);
        const tokens = qRes?.data || [];
        const activeTokens = tokens.filter((t) =>
          ['waiting', 'called', 'in-service'].includes(t.status)
        );
        const myToken = activeTokens.find(
          (t) =>
            (t.customerId && user?._id && t.customerId.toString() === user._id.toString()) ||
            (t.guestName && user?.name && t.guestName.toLowerCase() === user.name.toLowerCase())
        );

        if (myToken?._id) {
          const posRes = await queueApi.getQueuePosition(myToken._id);
          if (posRes?.success && posRes.data) {
            setQueueInfo({
              position: posRes.data.position || 0,
              estimatedWaitMinutes: posRes.data.estimatedWaitMinutes || 0,
              totalActive: Math.max(activeTokens.length, posRes.data.position || 1),
              tokenNumber: myToken.tokenNumber,
            });
          }
        } else {
          setQueueInfo({
            position: 0,
            estimatedWaitMinutes: 0,
            totalActive: activeTokens.length,
            tokenNumber: null,
          });
        }
      }
    } catch {
      // Keep graceful empty defaults
    } finally {
      setLoading(false);
    }
  }, [isUnlinkedAdmin, user?._id, user?.businessId, user?.name]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Next upcoming scheduled appointment
  const nextAppointment = useMemo(() => {
    const scheduled = appointments
      .filter((a) => a.status === 'scheduled')
      .sort((a, b) => {
        const da = new Date(a.date).getTime();
        const db = new Date(b.date).getTime();
        if (da !== db) return da - db;
        return String(a.startTime).localeCompare(String(b.startTime));
      });
    return scheduled[0] || null;
  }, [appointments]);

  // Booking dates set for "This week" dots
  const bookedDateSet = useMemo(() => {
    const set = new Set();
    appointments
      .filter((a) => a.status !== 'cancelled')
      .forEach((a) => {
        if (a.date) set.add(String(a.date).split('T')[0]);
      });
    return set;
  }, [appointments]);

  // Next 7 calendar days starting today
  const weekDays = useMemo(() => {
    const days = [];
    const base = new Date(`${todayStr}T00:00:00.000Z`);
    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setUTCDate(base.getUTCDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      const weekday = new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        timeZone: 'UTC',
      })
        .format(d)
        .toUpperCase();
      const dayNumber = String(d.getUTCDate()).padStart(2, '0');
      days.push({
        dateStr,
        weekday,
        dayNumber,
        hasBooking: bookedDateSet.has(dateStr),
      });
    }
    return days;
  }, [todayStr, bookedDateSet]);

  const selectedDayAppointments = useMemo(
    () =>
      appointments.filter(
        (a) => a.date && String(a.date).split('T')[0] === selectedDay && a.status !== 'cancelled'
      ),
    [appointments, selectedDay]
  );

  // Recent activity timeline from real appointments & token
  const activityItems = useMemo(() => {
    const list = [];
    if (queueInfo.tokenNumber) {
      const tokStr =
        queueInfo.tokenNumber < 10
          ? `0${queueInfo.tokenNumber}`
          : String(queueInfo.tokenNumber);
      list.push({
        id: 'token',
        title: `Token ${tokStr} active in queue`,
        time: 'Today',
      });
    }
    const recentAppts = [...appointments]
      .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date))
      .slice(0, 3);

    recentAppts.forEach((appt) => {
      const svcName = appt.serviceId?.name || 'Appointment';
      const verb =
        appt.status === 'cancelled'
          ? 'Cancelled'
          : appt.status === 'completed'
          ? 'Completed'
          : 'Booked';
      list.push({
        id: appt._id,
        title: `${verb} ${svcName}`,
        time: formatRelativeTime(appt.updatedAt || appt.createdAt || appt.date),
      });
    });

    if (recentAppts.length > 0 && recentAppts[0].status === 'scheduled') {
      list.push({
        id: 'email-note',
        title: 'Confirmation email sent',
        time: formatRelativeTime(recentAppts[0].createdAt || recentAppts[0].date),
      });
    }

    return list.slice(0, 4);
  }, [appointments, queueInfo.tokenNumber]);

  const isCustomer = user?.role === 'customer';
  const isStaffOrAdmin = user?.role === 'staff' || user?.role === 'admin';

  const headerAction = isCustomer ? (
    <Link to="/book">
      <Button variant="default">Book a slot</Button>
    </Link>
  ) : isUnlinkedAdmin ? (
    <Link to="/business/profile?onboarding=1">
      <Button variant="primary">Create your business →</Button>
    </Link>
  ) : user?.role === 'admin' ? (
    <Link to="/business-dashboard">
      <Button variant="default">Open analytics</Button>
    </Link>
  ) : (
    <Link to="/queue">
      <Button variant="default">Open queue desk</Button>
    </Link>
  );

  return (
    <PageWrapper
      eyebrow={<Chip variant="outline">{(user?.role || 'customer').toUpperCase()}</Chip>}
      title={`Hello, ${firstName}`}
      action={headerAction}
    >
      {loading ? (
        <div className="nu-card p-12 flex justify-center items-center">
          <Spinner size="lg" />
        </div>
      ) : (
        <div className="space-y-5">
          {isUnlinkedAdmin && (
            <section className="nu-card p-6 bg-[#EFE6D8]">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
                <div>
                  <Chip variant="orange">ONBOARDING · NEW BUSINESS</Chip>
                  <h2 className="mt-2 text-[26px] font-semibold text-[#13294B] leading-tight">
                    Launch your own business in 3 steps
                  </h2>
                  <p className="text-sm text-[#4A5B78] mt-1">
                    Set up your business profile, add your services and pricing, and add staff members so customers can book with you.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Link
                  to="/business/profile?onboarding=1"
                  className="nu-option bg-[#E06D2B] text-[#13294B] p-4 block"
                >
                  <span className="font-mono text-xs uppercase tracking-[0.08em]">STEP 01</span>
                  <p className="mt-1 text-lg font-semibold">Business bio &amp; hours</p>
                  <p className="text-xs text-[#13294B] mt-1">Name, address, timezone &amp; weekly slots</p>
                </Link>
                <Link
                  to="/services"
                  className="nu-option bg-[#F5EFE6] text-[#13294B] p-4 block"
                >
                  <span className="font-mono text-xs uppercase tracking-[0.08em] text-[#4A5B78]">STEP 02</span>
                  <p className="mt-1 text-lg font-semibold">Add services</p>
                  <p className="text-xs text-[#4A5B78] mt-1">Define durations, prices &amp; descriptions</p>
                </Link>
                <Link
                  to="/staff"
                  className="nu-option bg-[#3B7A9E] text-[#FFFFFF] p-4 block"
                >
                  <span className="font-mono text-xs uppercase tracking-[0.08em] text-[#FFFFFF]/80">STEP 03</span>
                  <p className="mt-1 text-lg font-semibold text-[#FFFFFF]">Add staff</p>
                  <p className="text-xs text-[#FFFFFF]/90 mt-1">Invite specialists &amp; assign services</p>
                </Link>
              </div>
            </section>
          )}
          {/* Row 1: Next Up Ticket | Your place in line | 3 stacked action cards */}
          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr_1fr] gap-[18px]">
            {/* 1. Slate Ticket */}
            <Ticket variant="slate" className="flex flex-col justify-between">
              <div>
                <Chip
                  variant="slate"
                  className="border-[#FFFFFF]/80 text-[#FFFFFF]"
                >
                  NEXT UP
                </Chip>
                {nextAppointment ? (
                  <>
                    <h2 className="mt-4 text-[28px] font-semibold leading-tight text-[#FFFFFF]">
                      {nextAppointment.serviceId?.name || 'Scheduled Service'}
                    </h2>
                    <p className="mt-1.5 text-sm text-[#FFFFFF]/90">
                      {formatShortDate(nextAppointment.date)} · {nextAppointment.startTime} ·{' '}
                      {isCustomer
                        ? `with ${nextAppointment.staffId?.name || 'Specialist'}`
                        : `for ${nextAppointment.customerId?.name || 'Customer'}`}
                    </p>
                  </>
                ) : (
                  <>
                    <h2 className="mt-4 text-[28px] font-semibold leading-tight text-[#FFFFFF]">
                      No upcoming slot
                    </h2>
                    <p className="mt-1.5 text-sm text-[#FFFFFF]/90">
                      {isCustomer
                        ? 'Reserve an appointment in four quick steps.'
                        : 'No scheduled visits waiting on your calendar.'}
                    </p>
                  </>
                )}
              </div>

              <div>
                <TicketPerforation />
                <div className="flex flex-wrap items-center gap-3">
                  {nextAppointment ? (
                    <>
                      <Button
                        variant="light"
                        size="sm"
                        onClick={() => navigate('/appointments')}
                      >
                        Reschedule
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="!border-[#13294B] text-[#13294B] hover:!bg-[#F5EFE6]/30"
                        onClick={() => navigate('/appointments')}
                      >
                        Cancel
                      </Button>
                    </>
                  ) : isCustomer ? (
                    <Button
                      variant="light"
                      size="sm"
                      onClick={() => navigate('/book')}
                    >
                      Book a slot
                    </Button>
                  ) : (
                    <Button
                      variant="light"
                      size="sm"
                      onClick={() => navigate('/appointments')}
                    >
                      View appointments
                    </Button>
                  )}
                </div>
              </div>
            </Ticket>

            {/* 2. DonutRing Queue Position Card */}
            <div className="nu-card p-6 flex flex-col items-center justify-center text-center">
              <h3 className="text-[20px] font-semibold text-[#13294B] mb-4">
                Your place in line
              </h3>
              <DonutRing
                value={queueInfo.position}
                max={queueInfo.totalActive}
                caption="IN LINE"
              />
              <p className="mt-4 text-sm text-[#4A5B78]">
                {queueInfo.position > 0
                  ? `About ${queueInfo.estimatedWaitMinutes} min to go`
                  : 'No active walk-in token'}
              </p>
            </div>

            {/* 3. Three Stacked Action Cards */}
            <div className="flex flex-col justify-between gap-3">
              <Link
                to={isStaffOrAdmin ? '/queue' : '/walk-in'}
                className="nu-option bg-[#E06D2B] text-[#13294B] px-5 py-3.5 block"
              >
                <p className="text-[17px] font-semibold leading-snug">
                  {isStaffOrAdmin ? 'Queue desk' : 'Take a token'}
                </p>
                <p className="text-xs text-[#13294B] mt-0.5">
                  {isStaffOrAdmin ? 'Call & complete live tokens' : 'Get a queue number now'}
                </p>
              </Link>

              <Link
                to="/appointments"
                className="nu-option bg-[#EFE6D8] text-[#13294B] px-5 py-3.5 block"
              >
                <p className="text-[17px] font-semibold leading-snug">Appointments</p>
                <p className="text-xs text-[#4A5B78] mt-0.5">
                  {isStaffOrAdmin ? 'Manage schedule & completions' : 'Reschedule or cancel'}
                </p>
              </Link>

              <Link
                to={
                  isCustomer
                    ? '/book'
                    : user?.role === 'admin'
                    ? '/business-dashboard'
                    : '/walk-in'
                }
                className="nu-option bg-[#3B7A9E] text-[#FFFFFF] px-5 py-3.5 block"
              >
                <p className="text-[17px] font-semibold leading-snug text-[#FFFFFF]">
                  {isCustomer
                    ? 'Book a slot'
                    : user?.role === 'admin'
                    ? 'Business analytics'
                    : 'Get a token'}
                </p>
                <p className="text-xs text-[#FFFFFF]/90 mt-0.5">
                  {isCustomer
                    ? 'Four quick steps'
                    : user?.role === 'admin'
                    ? 'Daily metrics & revenue'
                    : 'Issue a token for a visitor'}
                </p>
              </Link>
            </div>
          </div>

          {/* Row 2: This week day strip */}
          <section className="nu-card p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h3 className="text-[20px] font-semibold text-[#13294B]">This week</h3>
              <span className="font-mono text-[12px] uppercase tracking-[0.06em] text-[#4A5B78]">
                DOT = BOOKED
              </span>
            </div>

            <DayStrip
              days={weekDays}
              selectedDate={selectedDay}
              onSelect={setSelectedDay}
              name="dashboard-week"
              columnsClass="grid-cols-2 sm:grid-cols-4 lg:grid-cols-7"
              dateSizeClass="text-[22px]"
            />

            {selectedDayAppointments.length > 0 && (
              <div className="mt-4 pt-3 border-t-[1.5px] border-dashed border-[#13294B] flex flex-wrap gap-2">
                {selectedDayAppointments.map((a) => (
                  <Chip key={a._id} variant="beige">
                    {a.startTime} · {a.serviceId?.name || 'Appointment'}
                  </Chip>
                ))}
              </div>
            )}
          </section>

          {/* Row 3: Recent activity + Notifications */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">
            <section className="nu-card p-6">
              <h3 className="text-[20px] font-semibold text-[#13294B] mb-5">
                Recent activity
              </h3>
              <Timeline
                items={activityItems}
                emptyText="No recent appointments or token activity yet."
              />
            </section>

            <section className="nu-card p-6">
              <h3 className="text-[20px] font-semibold text-[#13294B] mb-5">
                Notifications
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <label
                    htmlFor="notif-email"
                    className="text-[15px] text-[#13294B] cursor-pointer"
                  >
                    Email confirmations
                  </label>
                  <Toggle
                    id="notif-email"
                    label="Email confirmations"
                    checked={notifPrefs.emailConfirmations}
                    onChange={(val) =>
                      setNotifPrefs((p) => ({ ...p, emailConfirmations: val }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <label
                    htmlFor="notif-reminder"
                    className="text-[15px] text-[#13294B] cursor-pointer"
                  >
                    Reminder 24 hours before
                  </label>
                  <Toggle
                    id="notif-reminder"
                    label="Reminder 24 hours before"
                    checked={notifPrefs.reminder24h}
                    onChange={(val) =>
                      setNotifPrefs((p) => ({ ...p, reminder24h: val }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <label
                    htmlFor="notif-call"
                    className="text-[15px] text-[#13294B] cursor-pointer"
                  >
                    Call alert when token is next
                  </label>
                  <Toggle
                    id="notif-call"
                    label="Call alert when token is next"
                    checked={notifPrefs.callAlertNext}
                    onChange={(val) =>
                      setNotifPrefs((p) => ({ ...p, callAlertNext: val }))
                    }
                  />
                </div>
              </div>
            </section>
          </div>
        </div>
      )}
    </PageWrapper>
  );
};

export default Dashboard;
