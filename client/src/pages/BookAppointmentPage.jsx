import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import PageWrapper from '../components/layout/PageWrapper';
import Button from '../components/ui/Button';
import Chip from '../components/ui/Chip';
import Stepper from '../components/ui/Stepper';
import DayStrip from '../components/ui/DayStrip';
import Ticket from '../components/ui/Ticket';
import Spinner from '../components/ui/Spinner';
import useToast from '../hooks/useToast';
import useAuth from '../hooks/useAuth';
import { getCurrentBusiness, getPublicBusinesses } from '../api/businessApi';
import { getServices } from '../api/serviceApi';
import { getStaff } from '../api/staffApi';
import { bookAppointment } from '../api/appointmentApi';
import { getAvailability } from '../api/availabilityApi';

const timeToMinutes = (timeStr) => {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
};

const minutesToTime = (totalMinutes) => {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const BookAppointmentPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  // Wizard state: 1: Service, 2: Staff, 3: Date & Time, 4: Review, 5: Success
  const [step, setStep] = useState(1);

  // Data state
  const [businesses, setBusinesses] = useState([]);
  const [business, setBusiness] = useState(null);
  const [services, setServices] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Selection state
  const [selectedService, setSelectedService] = useState(null);
  const [selectedStaff, setSelectedStaff] = useState('any');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [notes, setNotes] = useState('');

  // Real-time slot availability state (Module 6: Rule R1)
  const [apiSlots, setApiSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [bookedAppointment, setBookedAppointment] = useState(null);

  // Passive third-party Public Holiday check (cached per year)
  const holidaysCacheRef = useRef({});
  const [publicHoliday, setPublicHoliday] = useState(null);

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Build next 5 upcoming days for quick-tap DayStrip
  const upcomingDays = useMemo(() => {
    const days = [];
    const base = new Date();
    const tz = business?.timezone || 'Asia/Kolkata';

    for (let offset = 1; offset <= 10 && days.length < 5; offset += 1) {
      const d = new Date(base.getTime() + offset * 86400000);
      const dateStr = d.toISOString().split('T')[0];
      const fullDay = new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        timeZone: 'UTC',
      }).format(d);
      const hours = business?.operatingHours?.find((h) => h.day === fullDay);
      if (hours?.isClosed) continue;

      const weekday = new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        timeZone: tz,
      })
        .format(d)
        .toUpperCase();
      const dayNumber = new Intl.DateTimeFormat('en-US', {
        day: '2-digit',
        timeZone: tz,
      }).format(d);

      days.push({ dateStr, weekday, dayNumber });
    }
    return days;
  }, [business]);

  // Fetch initial businesses & services
  const loadInitialData = useCallback(async () => {
    try {
      setLoading(true);
      let list = [];
      try {
        const pubRes = await getPublicBusinesses();
        if (pubRes?.success && Array.isArray(pubRes.data) && pubRes.data.length > 0) {
          list = pubRes.data;
        }
      } catch {
        // fallback below
      }

      if (list.length === 0) {
        const bizRes = await getCurrentBusiness();
        if (bizRes?.success && bizRes.data) {
          list = [bizRes.data];
        }
      }

      if (list.length > 0) {
        setBusinesses(list);
        const initialBiz = list[0];
        setBusiness(initialBiz);

        const svcRes = await getServices(initialBiz._id, false);
        if (svcRes.success && svcRes.data) {
          setServices(svcRes.data);
        }
      }
    } catch {
      toast.error('Failed to load business details. Please ensure business profile is setup.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const handleBusinessChange = async (newBusinessId) => {
    const chosen = businesses.find((b) => b._id === newBusinessId);
    if (!chosen) return;
    setBusiness(chosen);
    setSelectedService(null);
    setSelectedStaff('any');
    setSelectedDate('');
    setSelectedTime('');
    setApiSlots([]);
    setStaffList([]);
    try {
      const svcRes = await getServices(chosen._id, false);
      if (svcRes.success && svcRes.data) {
        setServices(svcRes.data);
      } else {
        setServices([]);
      }
    } catch {
      setServices([]);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // When service is selected, load qualified staff for that service
  const handleServiceSelect = async (service) => {
    setSelectedService(service);
    setSelectedStaff('any');
    try {
      if (business) {
        const staffRes = await getStaff(business._id, service._id, false);
        if (staffRes.success && staffRes.data) {
          setStaffList(staffRes.data);
        }
      }
    } catch {
      toast.error('Failed to load staff list for this service.');
    }
    setStep(2);
  };

  // Operating hours for selected date
  const dayOperatingHours = useMemo(() => {
    if (!selectedDate || !business?.operatingHours) return null;
    const dateObj = new Date(selectedDate);
    const dayName = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      timeZone: business.timezone || 'Asia/Kolkata',
    }).format(dateObj);

    const hours = business.operatingHours.find((h) => h.day === dayName);
    return { dayName, ...hours };
  }, [selectedDate, business]);

  // Fallback local slot generator
  const availableSlots = useMemo(() => {
    if (!dayOperatingHours || dayOperatingHours.isClosed || !selectedService) {
      return [];
    }

    const openMin = timeToMinutes(dayOperatingHours.open);
    const closeMin = timeToMinutes(dayOperatingHours.close);
    const duration = selectedService.duration;
    const slots = [];
    const stepMin = 30;

    const now = new Date();
    const isToday = selectedDate === todayStr;
    const currentMin = now.getHours() * 60 + now.getMinutes();

    for (let m = openMin; m + duration <= closeMin; m += stepMin) {
      if (isToday && m <= currentMin + 15) {
        continue;
      }
      slots.push({
        start: minutesToTime(m),
        end: minutesToTime(m + duration),
      });
    }

    return slots;
  }, [dayOperatingHours, selectedService, selectedDate, todayStr]);

  const calculatedEndTime = useMemo(() => {
    if (!selectedTime || !selectedService) return '';
    const startMin = timeToMinutes(selectedTime);
    return minutesToTime(startMin + selectedService.duration);
  }, [selectedTime, selectedService]);

  const fetchAvailability = useCallback(async () => {
    if (!selectedDate || !business?._id || !selectedService?._id) return;
    try {
      setLoadingSlots(true);
      const staffParam =
        selectedStaff === 'any'
          ? 'any'
          : selectedStaff?.userId?._id || selectedStaff?._id;

      const res = await getAvailability({
        businessId: business._id,
        serviceId: selectedService._id,
        date: selectedDate,
        staffId: staffParam,
        stepMinutes: 30,
      });

      if (res.success && res.data) {
        setApiSlots(res.data.slots || []);
      }
    } catch {
      // Fallback
    } finally {
      setLoadingSlots(false);
    }
  }, [selectedDate, business, selectedService, selectedStaff]);

  useEffect(() => {
    if (step === 3 && selectedDate) {
      fetchAvailability();
    }
  }, [step, selectedDate, fetchAvailability]);

  useEffect(() => {
    if (!selectedDate) {
      setPublicHoliday(null);
      return;
    }

    const year = selectedDate.slice(0, 4);
    if (!/^\d{4}$/.test(year)) {
      setPublicHoliday(null);
      return;
    }

    const cached = holidaysCacheRef.current[year];
    if (cached) {
      setPublicHoliday(cached.find((h) => h.date === selectedDate) || null);
      return;
    }

    const controller = new AbortController();
    let active = true;

    const checkHoliday = async () => {
      try {
        const res = await fetch(
          `https://date.nager.at/api/v3/PublicHolidays/${year}/IN`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const holidays = await res.json();
        if (!Array.isArray(holidays)) return;
        holidaysCacheRef.current[year] = holidays;
        if (active) {
          setPublicHoliday(holidays.find((h) => h.date === selectedDate) || null);
        }
      } catch {
        if (active) setPublicHoliday(null);
      }
    };

    checkHoliday();
    return () => {
      active = false;
      controller.abort();
    };
  }, [selectedDate]);

  const handleBook = async () => {
    if (!business || !selectedService || !selectedDate || !selectedTime) {
      toast.error('Please complete all required fields');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        businessId: business._id,
        serviceId: selectedService._id,
        staffId: selectedStaff === 'any' ? 'any' : selectedStaff.userId?._id || selectedStaff._id,
        date: selectedDate,
        startTime: selectedTime,
        notes: notes.trim(),
      };

      const res = await bookAppointment(payload);
      setBookedAppointment(res.data);
      setStep(5);
      const recipientEmail = res.data?.customerId?.email || user?.email;
      toast.success(
        recipientEmail
          ? `Appointment booked! Confirmation email sent to ${recipientEmail}`
          : res.message || 'Appointment booked successfully!'
      );
    } catch (err) {
      if (err.response?.status === 409) {
        toast.error('Slot was just taken! Please select another time slot.');
        setStep(3);
        setSelectedTime('');
        fetchAvailability();
      } else {
        const msg = err.response?.data?.message || 'Failed to book appointment';
        toast.error(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <PageWrapper title="Book an Appointment">
        <div className="flex justify-center items-center py-20">
          <Spinner size="lg" />
        </div>
      </PageWrapper>
    );
  }

  // Step 5: Success Ticket (2-column horizontal pass like Take a Token)
  if (step === 5 && bookedAppointment) {
    const recipientEmail = bookedAppointment.customerId?.email || user?.email;
    return (
      <PageWrapper title="Booking Confirmation">
        <Ticket
          variant="cream"
          className="!p-0 shadow-[6px_6px_0_#13294B] overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr]">
            {/* Left Orange Stub */}
            <div className="bg-[#E06D2B] text-[#13294B] p-6 sm:p-7 flex flex-col justify-between border-b-[1.5px] lg:border-b-0 lg:border-r-[2px] lg:border-dashed border-[#13294B]">
              <div>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <Chip variant="beige">CONFIRMED</Chip>
                  {business?.name && (
                    <span className="font-mono text-xs uppercase tracking-[0.06em] text-[#13294B] truncate">
                      {business.name}
                    </span>
                  )}
                </div>

                <h2 className="mt-5 text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[#13294B]">
                  Appointment Confirmed!
                </h2>
                <p className="mt-2 text-sm text-[#13294B]/90">
                  Your appointment has been successfully scheduled.
                </p>
              </div>

              {recipientEmail && (
                <div className="mt-6 rounded-[14px] border-[1.5px] border-[#13294B] bg-[#F5EFE6] p-3.5 text-xs font-medium text-[#13294B] break-all">
                  {`Confirmation email sent to ${recipientEmail}`}
                </div>
              )}
            </div>

            {/* Right Details Panel */}
            <div className="p-6 sm:p-7 flex flex-col justify-between space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                  <span className="font-mono text-[11px] text-[#4A5B78] uppercase tracking-[0.08em] block">
                    Service
                  </span>
                  <p className="text-base font-semibold text-[#13294B] mt-0.5">
                    {bookedAppointment.serviceId?.name}
                  </p>
                </div>

                <div>
                  <span className="font-mono text-[11px] text-[#4A5B78] uppercase tracking-[0.08em] block">
                    Staff Member
                  </span>
                  <p className="text-base font-semibold text-[#13294B] mt-0.5">
                    {bookedAppointment.staffId?.name || 'Assigned Staff'}
                  </p>
                </div>

                <div>
                  <span className="font-mono text-[11px] text-[#4A5B78] uppercase tracking-[0.08em] block">
                    Price
                  </span>
                  <p className="font-mono text-base font-medium text-[#13294B] mt-0.5">
                    ₹{bookedAppointment.serviceId?.price}
                  </p>
                </div>

                <div>
                  <span className="font-mono text-[11px] text-[#4A5B78] uppercase tracking-[0.08em] block">
                    Date
                  </span>
                  <p className="text-sm font-semibold text-[#13294B] mt-0.5">
                    {new Date(bookedAppointment.date).toLocaleDateString('en-IN', {
                      weekday: 'short',
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                </div>

                <div className="col-span-2">
                  <span className="font-mono text-[11px] text-[#4A5B78] uppercase tracking-[0.08em] block">
                    Time
                  </span>
                  <p className="font-mono text-base font-medium text-[#13294B] mt-0.5">
                    {bookedAppointment.startTime} – {bookedAppointment.endTime}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t-[2px] border-dashed border-[#13294B]">
                <Button
                  variant="secondary"
                  className="flex-1 justify-center"
                  onClick={() => {
                    setStep(1);
                    setSelectedService(null);
                    setSelectedStaff('any');
                    setSelectedDate('');
                    setSelectedTime('');
                    setNotes('');
                    setBookedAppointment(null);
                  }}
                >
                  Book Another
                </Button>
                <Button
                  variant="primary"
                  className="flex-1 justify-center"
                  onClick={() => navigate('/dashboard')}
                >
                  Go to Dashboard
                </Button>
              </div>
            </div>
          </div>
        </Ticket>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper title="Book an Appointment">
      <div className="space-y-6">
        <Stepper
          currentStep={step}
          onStepClick={(target) => {
            if (target < step) setStep(target);
          }}
        />

        {/* Step 1: Select Service */}
        {step === 1 && (
          <div className="space-y-5">
            {businesses.length > 1 && (
              <div className="rounded-[22px] border-[1.5px] border-[#13294B] bg-[#EFE6D8] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label
                  htmlFor="bookingBusinessSelect"
                  className="text-sm font-semibold text-[#13294B]"
                >
                  Choose Business
                </label>
                <select
                  id="bookingBusinessSelect"
                  value={business?._id || ''}
                  onChange={(e) => handleBusinessChange(e.target.value)}
                  className="rounded-[14px] border-[1.5px] border-[#13294B] bg-[#F5EFE6] px-3.5 py-2 text-sm font-medium text-[#13294B]"
                >
                  {businesses.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[20px] font-semibold text-[#13294B]">1. Select a Service</h2>
              <span className="font-mono text-xs uppercase tracking-[0.08em] text-[#4A5B78]">
                {business?.name || 'NextUp Business'}
              </span>
            </div>

            {services.length === 0 ? (
              <div className="rounded-[22px] border-[1.5px] border-[#13294B] bg-[#EFE6D8] p-8 text-center">
                <p className="text-sm font-medium text-[#4A5B78]">
                  No active services currently available for booking.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {services.map((svc) => {
                  const isSelected = selectedService?._id === svc._id;
                  return (
                    <button
                      key={svc._id}
                      type="button"
                      onClick={() => handleServiceSelect(svc)}
                      className={`nu-option text-left p-5 cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'bg-[#E06D2B] text-[#13294B] shadow-[4px_4px_0_#13294B]'
                          : 'bg-[#EFE6D8] text-[#13294B]'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-3">
                        <div>
                          <h3 className="text-[17px] font-semibold text-[#13294B]">{svc.name}</h3>
                          {svc.description && (
                            <p className="text-xs text-[#4A5B78] mt-1 line-clamp-2">
                              {svc.description}
                            </p>
                          )}
                        </div>
                        <span className="font-mono text-base font-medium text-[#13294B] shrink-0">
                          ₹{svc.price}
                        </span>
                      </div>

                      <div className="mt-4 flex items-center justify-between">
                        <span className="font-mono text-xs uppercase tracking-[0.06em] text-[#4A5B78]">
                          {svc.duration} MIN
                        </span>
                        <span className="text-xs font-semibold text-[#13294B]">Select →</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Step 2: Select Staff */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[20px] font-semibold text-[#13294B]">
                2. Select Staff Member
              </h2>
              <Button variant="light" size="sm" onClick={() => setStep(1)}>
                ← Change Service
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Option A: Any Available Staff */}
              <button
                type="button"
                onClick={() => {
                  setSelectedStaff('any');
                  setStep(3);
                }}
                className={`nu-option text-left p-5 cursor-pointer flex items-center gap-3.5 ${
                  selectedStaff === 'any'
                    ? 'bg-[#E06D2B] text-[#13294B] shadow-[4px_4px_0_#13294B]'
                    : 'bg-[#EFE6D8] text-[#13294B]'
                }`}
              >
                <span className="w-11 h-11 shrink-0 rounded-full border-[1.5px] border-[#13294B] bg-[#B9D3E0] text-[#13294B] flex items-center justify-center font-mono text-lg font-medium">
                  ∞
                </span>
                <div>
                  <h3 className="font-semibold text-[16px] text-[#13294B]">
                    Any Available Staff
                  </h3>
                  <p className="text-xs text-[#4A5B78] mt-0.5">
                    Auto-assigns the fastest available specialist
                  </p>
                </div>
              </button>

              {/* Option B: Specific Staff Members */}
              {staffList.map((st) => {
                const isSelected = selectedStaff?._id === st._id;
                return (
                  <button
                    key={st._id}
                    type="button"
                    onClick={() => {
                      setSelectedStaff(st);
                      setStep(3);
                    }}
                    className={`nu-option text-left p-5 cursor-pointer flex items-center gap-3.5 ${
                      isSelected
                        ? 'bg-[#E06D2B] text-[#13294B] shadow-[4px_4px_0_#13294B]'
                        : 'bg-[#EFE6D8] text-[#13294B]'
                    }`}
                  >
                    <span className="w-11 h-11 shrink-0 rounded-full border-[1.5px] border-[#13294B] bg-[#B9D3E0] text-[#13294B] flex items-center justify-center font-semibold text-base">
                      {st.userId?.name?.charAt(0)?.toUpperCase() || 'S'}
                    </span>
                    <div>
                      <h3 className="font-semibold text-[16px] text-[#13294B]">
                        {st.userId?.name || 'Staff Member'}
                      </h3>
                      <p className="text-xs text-[#4A5B78] mt-0.5">Assigned Specialist</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Date & Time Slot */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[20px] font-semibold text-[#13294B]">3. Pick Date & Time</h2>
              <Button variant="light" size="sm" onClick={() => setStep(2)}>
                ← Change Staff
              </Button>
            </div>

            <div className="rounded-[26px] border-[1.5px] border-[#13294B] bg-[#EFE6D8] p-5 sm:p-6 space-y-5">
              {/* Quick Day Strip + Date Input */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label
                    htmlFor="appointmentDate"
                    className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-[#4A5B78]"
                  >
                    Select Appointment Date *
                  </label>
                  <input
                    id="appointmentDate"
                    type="date"
                    min={todayStr}
                    value={selectedDate}
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      setSelectedTime('');
                    }}
                    className="w-full sm:w-52 rounded-[14px] border-[1.5px] border-[#13294B] bg-[#F5EFE6] px-3 py-1.5 text-sm font-mono text-[#13294B]"
                  />
                </div>

                {upcomingDays.length > 0 && (
                  <DayStrip
                    days={upcomingDays}
                    selectedDate={selectedDate}
                    onSelect={(dateStr) => {
                      setSelectedDate(dateStr);
                      setSelectedTime('');
                    }}
                  />
                )}
              </div>

              {/* Operating Hours Info */}
              {selectedDate && dayOperatingHours && (
                <div
                  className={`rounded-[14px] border-[1.5px] border-[#13294B] px-4 py-2.5 text-xs font-medium text-[#13294B] ${
                    dayOperatingHours.isClosed ? 'bg-[#F7D5BF]' : 'bg-[#B9D3E0]/50'
                  }`}
                >
                  <strong>{dayOperatingHours.dayName}:</strong>{' '}
                  {dayOperatingHours.isClosed
                    ? 'Business is closed on this day. Please select another date.'
                    : `Operating Hours ${dayOperatingHours.open} – ${dayOperatingHours.close}`}
                </div>
              )}

              {selectedDate && publicHoliday && (
                <div className="rounded-[14px] border-[1.5px] border-[#13294B] bg-[#F7D5BF] px-4 py-2.5 text-xs font-medium text-[#13294B]">
                  <strong>Public Holiday:</strong>{' '}
                  {publicHoliday.name || publicHoliday.localName} — please verify availability before booking.
                </div>
              )}

              {/* Time Slots Grid */}
              {selectedDate && !dayOperatingHours?.isClosed && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-[#4A5B78]">
                      TIME · AVAILABLE SLOTS ({selectedService?.duration} MIN)
                    </span>
                    {loadingSlots && (
                      <span className="text-xs font-medium text-[#3B7A9E] flex items-center gap-1.5">
                        <Spinner size="sm" /> Checking slot availability...
                      </span>
                    )}
                  </div>

                  {apiSlots.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                      {apiSlots.map((slot) => {
                        const isSelected = selectedTime === slot.startTime;
                        return (
                          <button
                            key={slot.startTime}
                            type="button"
                            disabled={!slot.isAvailable}
                            onClick={() => slot.isAvailable && setSelectedTime(slot.startTime)}
                            title={
                              !slot.isAvailable
                                ? `Unavailable (${slot.reason || 'Booked'})`
                                : 'Available'
                            }
                            className={`rounded-[16px] border-[1.5px] border-[#13294B] py-2.5 px-3 font-mono text-[16px] font-medium transition-all text-center ${
                              !slot.isAvailable
                                ? 'bg-[#F5EFE6] text-[#4A5B78] opacity-45 line-through cursor-not-allowed'
                                : isSelected
                                ? 'bg-[#E06D2B] text-[#13294B] shadow-[3px_3px_0_#13294B] cursor-pointer'
                                : 'bg-[#F5EFE6] text-[#13294B] hover:-translate-x-0.5 hover:-translate-y-0.5 cursor-pointer'
                            }`}
                          >
                            {slot.startTime}
                          </button>
                        );
                      })}
                    </div>
                  ) : availableSlots.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                      {availableSlots.map((slot) => {
                        const isSelected = selectedTime === slot.start;
                        return (
                          <button
                            key={slot.start}
                            type="button"
                            onClick={() => setSelectedTime(slot.start)}
                            className={`rounded-[16px] border-[1.5px] border-[#13294B] py-2.5 px-3 font-mono text-[16px] font-medium transition-all text-center cursor-pointer ${
                              isSelected
                                ? 'bg-[#E06D2B] text-[#13294B] shadow-[3px_3px_0_#13294B]'
                                : 'bg-[#F5EFE6] text-[#13294B] hover:-translate-x-0.5 hover:-translate-y-0.5'
                            }`}
                          >
                            {slot.start}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-[#4A5B78] italic">
                      No slots available for this day.
                    </p>
                  )}

                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#4A5B78]">
                    STRUCK-THROUGH SLOTS ARE TAKEN
                  </p>
                </div>
              )}

              {selectedTime && (
                <div className="rounded-[14px] border-[1.5px] border-[#13294B] bg-[#B9D3E0]/45 px-4 py-2.5 text-xs font-medium text-[#13294B] flex justify-between items-center">
                  <span>Selected Time Slot</span>
                  <span className="font-mono font-semibold">
                    {selectedTime} – {calculatedEndTime}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <Button variant="light" onClick={() => setStep(2)}>
                  ← Back
                </Button>
                <Button
                  variant="primary"
                  disabled={!selectedDate || !selectedTime}
                  onClick={() => setStep(4)}
                >
                  Continue to Summary →
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Horizontal Token-Style Ticket Review & Confirm */}
        {step === 4 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[20px] font-semibold text-[#13294B]">
                4. Review &amp; Confirm
              </h2>
              <Button variant="light" size="sm" onClick={() => setStep(3)}>
                ← Change Time
              </Button>
            </div>

            <Ticket
              variant="cream"
              className="!p-0 shadow-[6px_6px_0_#13294B] overflow-hidden"
            >
              <div className="grid grid-cols-1 lg:grid-cols-[330px_1fr]">
                {/* Left Slate Stub */}
                <div className="bg-[#3B7A9E] text-[#FFFFFF] p-6 sm:p-7 flex flex-col justify-between border-b-[1.5px] lg:border-b-0 lg:border-r-[2px] lg:border-dashed border-[#13294B]">
                  <div>
                    <Chip variant="slate" className="border-[#FFFFFF]/80 text-[#FFFFFF]">
                      BOOKING RECEIPT
                    </Chip>
                    <h3 className="mt-4 text-[26px] font-semibold leading-tight text-[#FFFFFF]">
                      Review your booking
                    </h3>
                    <p className="mt-1 font-mono text-xs uppercase tracking-[0.08em] text-[#F5EFE6]/85">
                      {business?.name || 'NextUp Business'}
                    </p>
                  </div>

                  <div className="mt-6 rounded-[16px] border-[1.5px] border-[#FFFFFF]/35 bg-[#13294B]/30 p-4">
                    <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#F5EFE6]/80 block">
                      Total Payable
                    </span>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="font-mono text-3xl font-medium text-[#FFFFFF]">
                        ₹{selectedService?.price}
                      </span>
                      <span className="font-mono text-xs text-[#F5EFE6]/85">
                        {selectedService?.duration} mins
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Cream Details & Confirm */}
                <div className="p-6 sm:p-7 flex flex-col justify-between space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <span className="font-mono text-[11px] text-[#4A5B78] uppercase tracking-[0.08em] block">
                        Service
                      </span>
                      <p className="text-sm font-semibold text-[#13294B] mt-0.5">
                        {selectedService?.name}
                      </p>
                    </div>

                    <div>
                      <span className="font-mono text-[11px] text-[#4A5B78] uppercase tracking-[0.08em] block">
                        Staff
                      </span>
                      <p className="text-sm font-semibold text-[#13294B] mt-0.5">
                        {selectedStaff === 'any'
                          ? 'Any Available'
                          : selectedStaff.userId?.name || 'Assigned Staff'}
                      </p>
                    </div>

                    <div>
                      <span className="font-mono text-[11px] text-[#4A5B78] uppercase tracking-[0.08em] block">
                        Date
                      </span>
                      <p className="text-sm font-semibold text-[#13294B] mt-0.5">
                        {new Date(selectedDate).toLocaleDateString('en-IN', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </div>

                    <div>
                      <span className="font-mono text-[11px] text-[#4A5B78] uppercase tracking-[0.08em] block">
                        Time
                      </span>
                      <p className="font-mono text-sm font-medium text-[#13294B] mt-0.5">
                        {selectedTime} – {calculatedEndTime}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="bookingNotes"
                      className="block text-sm font-medium text-[#13294B] mb-1.5"
                    >
                      Special Notes or Requests (Optional)
                    </label>
                    <textarea
                      id="bookingNotes"
                      rows={2}
                      placeholder="e.g. Any specific preference, questions, or notes..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full rounded-[14px] border-[1.5px] border-[#13294B] bg-[#F5EFE6] px-3.5 py-2 text-sm text-[#13294B] placeholder:text-[#4A5B78]"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t-[2px] border-dashed border-[#13294B]">
                    <Button
                      variant="secondary"
                      className="w-full sm:w-auto"
                      onClick={() => setStep(3)}
                    >
                      Back
                    </Button>
                    <Button
                      variant="primary"
                      className="w-full sm:w-auto"
                      loading={submitting}
                      onClick={handleBook}
                    >
                      Confirm & Book Appointment
                    </Button>
                  </div>
                </div>
              </div>
            </Ticket>
          </div>
        )}
      </div>
    </PageWrapper>
  );
};

export default BookAppointmentPage;
