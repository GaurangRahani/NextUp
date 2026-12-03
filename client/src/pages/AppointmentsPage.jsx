import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import PageWrapper from '../components/layout/PageWrapper';
import Button from '../components/ui/Button';
import StatusChip from '../components/ui/StatusChip';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';
import useToast from '../hooks/useToast';
import useAuth from '../hooks/useAuth';
import {
  getAppointments,
  cancelAppointment,
  rescheduleAppointment,
  updateAppointmentStatus,
} from '../api/appointmentApi';
import { getAvailability } from '../api/availabilityApi';

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'scheduled', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'no-show', label: 'No-show' },
];

const formatDateBadge = (dateValue) => {
  if (!dateValue) return { month: '—', day: '—' };
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return { month: '—', day: '—' };
  const month = parsed
    .toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
    .toUpperCase();
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  return { month, day };
};

const AppointmentsPage = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming' or 'past'
  const [statusFilter, setStatusFilter] = useState('all');
  const [appointments, setAppointments] = useState([]);
  const [expandedIds, setExpandedIds] = useState([]);
  const [loading, setLoading] = useState(true);

  // Cancel Modal State
  const [apptToCancel, setApptToCancel] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  // Reschedule Modal State
  const [apptToReschedule, setApptToReschedule] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);

  // Action status loading (for mark complete / no-show)
  const [updatingId, setUpdatingId] = useState(null);

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  const loadAppointments = useCallback(async () => {
    try {
      setLoading(true);
      const params = { timeframe: activeTab };
      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }
      const res = await getAppointments(params);
      if (res.success && res.data) {
        setAppointments(res.data);
        const firstScheduled = res.data.find((a) => a.status === 'scheduled');
        setExpandedIds(firstScheduled ? [firstScheduled._id] : []);
      }
    } catch (err) {
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  }, [activeTab, statusFilter, toast]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  // Load slot availability when rescheduling date changes
  useEffect(() => {
    const fetchSlots = async () => {
      if (!apptToReschedule || !newDate) return;
      try {
        setLoadingSlots(true);
        const businessId =
          apptToReschedule.businessId?._id || apptToReschedule.businessId;
        const serviceId =
          apptToReschedule.serviceId?._id || apptToReschedule.serviceId;
        const staffId =
          apptToReschedule.staffId?._id || apptToReschedule.staffId;

        const res = await getAvailability({
          businessId,
          serviceId,
          staffId,
          date: newDate,
          stepMinutes: 30,
        });

        if (res.success && res.data) {
          setAvailableSlots(res.data.slots || []);
        }
      } catch (err) {
        toast.error('Failed to load available slots for this date');
      } finally {
        setLoadingSlots(false);
      }
    };

    fetchSlots();
  }, [apptToReschedule, newDate, toast]);

  // Handle Cancel Submit
  const handleCancelSubmit = async () => {
    if (!apptToCancel) return;
    setCancelling(true);
    try {
      const res = await cancelAppointment(apptToCancel._id, cancelReason);
      const recipientEmail = res.data?.customerId?.email || user?.email;
      toast.success(
        recipientEmail
          ? `Appointment cancelled. Cancellation notice sent to ${recipientEmail}`
          : res.message || 'Appointment cancelled successfully'
      );
      setApptToCancel(null);
      setCancelReason('');
      loadAppointments();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to cancel appointment';
      toast.error(msg);
    } finally {
      setCancelling(false);
    }
  };

  // Handle Reschedule Submit
  const handleRescheduleSubmit = async () => {
    if (!apptToReschedule || !newDate || !newTime) {
      toast.error('Please pick a new date and time slot');
      return;
    }

    setRescheduling(true);
    try {
      const res = await rescheduleAppointment(apptToReschedule._id, {
        date: newDate,
        startTime: newTime,
      });
      const recipientEmail = res.data?.customerId?.email || user?.email;
      toast.success(
        recipientEmail
          ? `Appointment rescheduled. Notice sent to ${recipientEmail}`
          : res.message || 'Appointment rescheduled successfully'
      );
      setApptToReschedule(null);
      setNewDate('');
      setNewTime('');
      setAvailableSlots([]);
      loadAppointments();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to reschedule appointment';
      toast.error(msg);
    } finally {
      setRescheduling(false);
    }
  };

  // Handle Status Update (Staff / Admin action)
  const handleStatusChange = async (id, newStatus) => {
    setUpdatingId(id);
    try {
      const res = await updateAppointmentStatus(id, newStatus);
      toast.success(res.message || `Appointment marked as ${newStatus}`);
      loadAppointments();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update status';
      toast.error(msg);
    } finally {
      setUpdatingId(null);
    }
  };

  const toggleExpand = (id) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <PageWrapper
      title="Appointments"
      action={
        user?.role === 'customer' ? (
          <Link to="/book">
            <Button size="sm">+ Book new</Button>
          </Link>
        ) : null
      }
    >
      {/* Tabs & Status Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('upcoming');
              setStatusFilter('all');
            }}
            className={`px-5 py-2 text-sm font-semibold rounded-full border-[1.5px] border-[#13294B] transition-all cursor-pointer ${
              activeTab === 'upcoming'
                ? 'bg-[#E06D2B] text-[#13294B] shadow-[0_2px_0_#13294B]'
                : 'bg-[#EFE6D8] text-[#13294B] hover:bg-[#F5EFE6]'
            }`}
          >
            Upcoming
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('past');
              setStatusFilter('all');
            }}
            className={`px-5 py-2 text-sm font-semibold rounded-full border-[1.5px] border-[#13294B] transition-all cursor-pointer ${
              activeTab === 'past'
                ? 'bg-[#E06D2B] text-[#13294B] shadow-[0_2px_0_#13294B]'
                : 'bg-[#EFE6D8] text-[#13294B] hover:bg-[#F5EFE6]'
            }`}
          >
            Past
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#4A5B78] mr-1">
            Status
          </span>
          {STATUS_FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatusFilter(opt.value)}
              className={`px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-full border-[1.5px] border-[#13294B] transition-all cursor-pointer ${
                statusFilter === opt.value
                  ? 'bg-[#E06D2B] text-[#13294B] shadow-[0_2px_0_#13294B]'
                  : 'bg-[#EFE6D8] text-[#13294B] hover:bg-[#F5EFE6]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Appointments List */}
      {loading ? (
        <div className="flex justify-center items-center py-20">
          <Spinner size="lg" />
        </div>
      ) : appointments.length === 0 ? (
        <div className="text-center py-16 rounded-[22px] border-[1.5px] border-[#13294B] bg-[#EFE6D8] p-8 space-y-3">
          <p className="text-[#13294B] font-semibold text-base">No appointments found</p>
          <p className="text-sm text-[#4A5B78]">
            {activeTab === 'upcoming'
              ? 'You have no scheduled upcoming appointments.'
              : 'No past appointment history found.'}
          </p>
          {activeTab === 'upcoming' && user?.role === 'customer' && (
            <div className="pt-2">
              <Link to="/book">
                <Button size="sm">Book an Appointment</Button>
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((appt) => {
            const isScheduled = appt.status === 'scheduled';
            const isExpanded = isScheduled && expandedIds.includes(appt._id);
            const { month, day } = formatDateBadge(appt.date);

            return (
              <div
                key={appt._id}
                className="rounded-[22px] border-[1.5px] border-[#13294B] bg-[#EFE6D8] p-5 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <div className="w-[68px] shrink-0 rounded-[14px] bg-[#3B7A9E] text-white text-center py-2.5 px-2">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/90">
                        {month}
                      </p>
                      <p className="font-mono text-[22px] font-bold leading-tight mt-0.5">
                        {day}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <h3 className="font-bold text-[#13294B] text-[18px] leading-snug">
                        {appt.serviceId?.name || 'Service'}
                      </h3>
                      <p className="font-mono text-[13px] text-[#4A5B78] mt-0.5 flex flex-wrap items-center gap-x-1.5">
                        <span>{appt.startTime} – {appt.endTime}</span>
                        <span>·</span>
                        <span>
                          with <span className="font-medium">{appt.staffId?.name || 'Staff Member'}</span>
                        </span>
                        <span>·</span>
                        <span>₹{appt.serviceId?.price || 0}</span>
                      </p>
                      {user?.role !== 'customer' && (
                        <p className="text-[13px] text-[#4A5B78] mt-0.5">
                          Customer: {appt.customerId?.name || 'Customer'}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                    <StatusChip status={appt.status} />
                    {isScheduled && (
                      <button
                        type="button"
                        onClick={() => toggleExpand(appt._id)}
                        aria-label={isExpanded ? 'Collapse actions' : 'Expand actions'}
                        className={`w-8 h-8 rounded-full border-[1.5px] border-[#13294B] inline-flex items-center justify-center text-sm font-bold transition-colors cursor-pointer ${
                          isExpanded
                            ? 'bg-[#E06D2B] text-[#13294B]'
                            : 'bg-[#F5EFE6] text-[#13294B] hover:bg-[#B9D3E0]'
                        }`}
                      >
                        {isExpanded ? '×' : '+'}
                      </button>
                    )}
                  </div>
                </div>

                {appt.cancellationReason && (
                  <div className="mt-3 px-3.5 py-2.5 rounded-[14px] border border-[#13294B] bg-[#F7D5BF] text-xs text-[#13294B]">
                    <strong>Cancellation Reason:</strong> {appt.cancellationReason}
                  </div>
                )}

                {isScheduled && isExpanded && (
                  <div className="mt-4 pt-4 border-t-[1.5px] border-dashed border-[#13294B]/40 flex flex-wrap items-center gap-3">
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => {
                        setApptToReschedule(appt);
                        setNewDate(appt.date ? appt.date.split('T')[0] : '');
                        setNewTime('');
                      }}
                    >
                      Reschedule
                    </Button>

                    {user?.role !== 'customer' && (
                      <>
                        <Button
                          variant="light"
                          size="sm"
                          loading={updatingId === appt._id}
                          onClick={() => handleStatusChange(appt._id, 'completed')}
                        >
                          Mark complete
                        </Button>
                        <Button
                          variant="light"
                          size="sm"
                          loading={updatingId === appt._id}
                          onClick={() => handleStatusChange(appt._id, 'no-show')}
                        >
                          No-show
                        </Button>
                      </>
                    )}

                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setApptToCancel(appt)}
                    >
                      Cancel appointment
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      <Modal
        isOpen={!!apptToCancel}
        onClose={() => setApptToCancel(null)}
        title="Cancel Appointment"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#4A5B78]">
            Are you sure you want to cancel your appointment for{' '}
            <strong className="text-[#13294B]">{apptToCancel?.serviceId?.name}</strong> on{' '}
            <strong className="text-[#13294B]">
              {apptToCancel?.date && new Date(apptToCancel.date).toLocaleDateString()} at{' '}
              {apptToCancel?.startTime}
            </strong>
            ?
          </p>

          <div>
            <label className="block text-xs font-semibold text-[#13294B] mb-1.5">
              Reason for Cancellation (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Schedule conflict, feeling unwell..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full px-3.5 py-2.5 border-[1.5px] border-[#13294B] rounded-[14px] bg-[#F5EFE6] text-sm text-[#13294B] placeholder:text-[#4A5B78] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="light"
              size="sm"
              onClick={() => setApptToCancel(null)}
            >
              Keep Appointment
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={cancelling}
              onClick={handleCancelSubmit}
            >
              Confirm Cancellation
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        isOpen={!!apptToReschedule}
        onClose={() => setApptToReschedule(null)}
        title="Reschedule Appointment"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#4A5B78]">
            Rescheduling for <strong className="text-[#13294B]">{apptToReschedule?.serviceId?.name}</strong> with{' '}
            <strong className="text-[#13294B]">{apptToReschedule?.staffId?.name}</strong>.
          </p>

          <div>
            <label htmlFor="rescheduleDate" className="block text-sm font-semibold text-[#13294B] mb-1.5">
              Select New Date *
            </label>
            <input
              id="rescheduleDate"
              type="date"
              min={todayStr}
              value={newDate}
              onChange={(e) => {
                setNewDate(e.target.value);
                setNewTime('');
              }}
              className="w-full px-3.5 py-2.5 border-[1.5px] border-[#13294B] rounded-[14px] bg-[#F5EFE6] text-sm font-mono text-[#13294B] focus:outline-none"
            />
          </div>

          {newDate && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold text-[#13294B]">
                  Select New Time Slot *
                </label>
                {loadingSlots && (
                  <span className="text-xs text-[#3B7A9E] flex items-center gap-1">
                    <Spinner size="sm" /> Checking available slots...
                  </span>
                )}
              </div>

              {availableSlots.length === 0 ? (
                <p className="text-xs text-[#4A5B78] italic">
                  No slots available for this date. Please select another date.
                </p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1">
                  {availableSlots.map((slot) => {
                    const isSelected = newTime === slot.startTime;
                    return (
                      <button
                        key={slot.startTime}
                        type="button"
                        disabled={!slot.isAvailable}
                        onClick={() => slot.isAvailable && setNewTime(slot.startTime)}
                        className={`py-2 px-2 font-mono text-xs font-semibold rounded-[12px] border-[1.5px] transition-all text-center ${
                          isSelected
                            ? 'bg-[#E06D2B] text-[#13294B] border-[#13294B] shadow-[0_2px_0_#13294B]'
                            : slot.isAvailable
                            ? 'bg-[#F5EFE6] text-[#13294B] border-[#13294B] hover:bg-[#B9D3E0] cursor-pointer'
                            : 'bg-[#EFE6D8] text-[#4A5B78] border-[#13294B]/30 cursor-not-allowed line-through opacity-60'
                        }`}
                      >
                        {slot.startTime}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {newTime && (
            <div className="p-3 bg-[#B9D3E0]/50 border-[1.5px] border-[#13294B] rounded-[14px] text-xs text-[#13294B]">
              New appointment time: <strong className="font-mono">{newDate} at {newTime}</strong>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t-[1.5px] border-dashed border-[#13294B]/35">
            <Button
              variant="light"
              size="sm"
              onClick={() => setApptToReschedule(null)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!newDate || !newTime}
              loading={rescheduling}
              onClick={handleRescheduleSubmit}
            >
              Confirm Reschedule
            </Button>
          </div>
        </div>
      </Modal>
    </PageWrapper>
  );
};

export default AppointmentsPage;
