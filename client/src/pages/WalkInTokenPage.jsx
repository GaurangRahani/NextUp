import { useState, useEffect, useCallback, useRef } from 'react';
import PageWrapper from '../components/layout/PageWrapper';
import Button from '../components/ui/Button';
import Chip from '../components/ui/Chip';
import StatusChip from '../components/ui/StatusChip';
import Ticket, { TicketPerforation } from '../components/ui/Ticket';
import Input from '../components/ui/Input';
import Spinner from '../components/ui/Spinner';
import useToast from '../hooks/useToast';
import useAuth from '../hooks/useAuth';
import { getCurrentBusiness, getDefaultBusiness, getPublicBusinesses } from '../api/businessApi';
import { getServices } from '../api/serviceApi';
import { queueApi } from '../api/queueApi';

const formatTwoDigit = (num) => {
  if (num === null || num === undefined || num === '') return '--';
  const n = Number(num);
  if (Number.isNaN(n)) return '--';
  return n < 10 ? `0${n}` : String(n);
};

const WalkInTokenPage = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [businesses, setBusinesses] = useState([]);
  const [business, setBusiness] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form inputs
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [guestName, setGuestName] = useState(user?.name || '');
  const [guestPhone, setGuestPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Issued token state
  const [issuedToken, setIssuedToken] = useState(null);

  // M10: Live queue position & wait estimate for issued token (Rule R8)
  const [queuePosition, setQueuePosition] = useState(null);
  const [positionLoading, setPositionLoading] = useState(false);
  const positionIntervalRef = useRef(null);

  // Live queue list for today
  const [todayTokens, setTodayTokens] = useState([]);
  const [loadingQueue, setLoadingQueue] = useState(false);

  const loadBusinessContext = useCallback(async (biz) => {
    if (!biz) return;
    setBusiness(biz);
    setSelectedServiceId('');

    const svcRes = await getServices(biz._id, false);
    if (svcRes.success && svcRes.data) {
      const activeOnly = svcRes.data.filter((s) => s.isActive);
      setServices(activeOnly);
      if (activeOnly.length > 0) {
        setSelectedServiceId(activeOnly[0]._id);
      }
    } else {
      setServices([]);
    }

    try {
      const qRes = await queueApi.getTodayQueue(biz._id);
      if (qRes.success && qRes.data) {
        setTodayTokens(qRes.data);
      } else {
        setTodayTokens([]);
      }
    } catch {
      setTodayTokens([]);
    }
  }, []);

  // Load business & services
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      let list = [];
      let biz = null;

      // Staff/admin with their own business stay scoped to it; customers/guests can pick any business
      if (user && (user.role === 'staff' || user.role === 'admin') && user.businessId) {
        try {
          const bizRes = await getCurrentBusiness();
          if (bizRes.success && bizRes.data) {
            biz = bizRes.data;
            list = [biz];
          }
        } catch {
          // fallback
        }
      }

      if (list.length === 0) {
        try {
          const pubRes = await getPublicBusinesses();
          if (pubRes?.success && Array.isArray(pubRes.data) && pubRes.data.length > 0) {
            list = pubRes.data;
            if (list.length === 1) {
              biz = list[0];
            }
          }
        } catch {
          // fallback
        }
      }

      if (list.length === 0 && !biz && user) {
        try {
          const bizRes = await getCurrentBusiness();
          if (bizRes.success && bizRes.data) {
            biz = bizRes.data;
            list = [biz];
          }
        } catch {
          // fallback
        }
      }

      if (list.length === 0 && !biz) {
        const defaultBizRes = await getDefaultBusiness();
        if (defaultBizRes.success && defaultBizRes.data) {
          biz = defaultBizRes.data;
          list = [biz];
        }
      }

      if (list.length > 0) {
        setBusinesses(list);
        if (biz) {
          await loadBusinessContext(biz);
        } else {
          setBusiness(null);
          setServices([]);
          setSelectedServiceId('');
          setTodayTokens([]);
        }
      }
    } catch (err) {
      toast.error('Failed to load business details for walk-in kiosk.');
    } finally {
      setLoading(false);
    }
  }, [user, toast, loadBusinessContext]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Update guestName if user logs in later
  useEffect(() => {
    if (user?.name && !guestName) {
      setGuestName(user.name);
    }
  }, [user, guestName]);

  const refreshTodayQueue = async (bizId) => {
    try {
      setLoadingQueue(true);
      const res = await queueApi.getTodayQueue(bizId || business?._id);
      if (res.success && res.data) {
        setTodayTokens(res.data);
      }
    } catch {
      // ignore
    } finally {
      setLoadingQueue(false);
    }
  };

  const handleGenerateToken = async (e) => {
    e.preventDefault();

    if (!selectedServiceId) {
      toast.error('Please select a service');
      return;
    }

    if (!user && (!guestName || guestName.trim().length < 2)) {
      toast.error('Please enter your name (at least 2 characters)');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        businessId: business._id,
        serviceId: selectedServiceId,
        guestName: guestName.trim(),
        guestPhone: guestPhone.trim(),
      };

      const res = await queueApi.generateToken(payload);
      if (res.success && res.data) {
        setIssuedToken(res.data);
        toast.success(`Token #${res.data.tokenNumber} issued successfully!`);
        refreshTodayQueue(business._id);
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to issue token';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setIssuedToken(null);
    setQueuePosition(null);
    // Stop position polling when resetting
    if (positionIntervalRef.current) {
      clearInterval(positionIntervalRef.current);
      positionIntervalRef.current = null;
    }
    if (!user) {
      setGuestName('');
      setGuestPhone('');
    }
  };

  // M10: Fetch live position for the issued token
  const fetchQueuePosition = useCallback(async (tokenId) => {
    if (!tokenId) return;
    try {
      setPositionLoading(true);
      const res = await queueApi.getQueuePosition(tokenId);
      if (res.success && res.data) {
        setQueuePosition(res.data);
      }
    } catch {
      // Non-critical — keep showing last known position
    } finally {
      setPositionLoading(false);
    }
  }, []);

  // Start/stop polling when a token is issued
  useEffect(() => {
    if (issuedToken?._id) {
      // Fetch immediately
      fetchQueuePosition(issuedToken._id);
      // Then poll every 15 seconds (R8: recalculate after each queue change)
      positionIntervalRef.current = setInterval(() => {
        fetchQueuePosition(issuedToken._id);
      }, 15000);
    }
    return () => {
      if (positionIntervalRef.current) {
        clearInterval(positionIntervalRef.current);
        positionIntervalRef.current = null;
      }
    };
  }, [issuedToken, fetchQueuePosition]);

  const selectedServiceObj = services.find((s) => s._id === selectedServiceId);

  const activeNowToken =
    todayTokens.find((t) => t.status === 'in-service') ||
    todayTokens.find((t) => t.status === 'called') ||
    todayTokens.find((t) => t.status === 'waiting');

  if (loading) {
    return (
      <PageWrapper title="Take a token">
        <div className="flex flex-col items-center justify-center py-24 text-[#4A5B78]">
          <Spinner size="lg" />
          <p className="mt-4 text-sm font-medium">Initializing walk-in kiosk...</p>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper title="Take a token">
      <div className="space-y-6">
        {/* Multi-Business Selector FIRST (when multiple businesses exist & before token issued) */}
        {!issuedToken && businesses.length > 1 && (
          <div className="rounded-[24px] border-[1.5px] border-[#13294B] bg-[#EFE6D8] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <label
                  htmlFor="kioskBusinessSelect"
                  className="text-base font-semibold text-[#13294B] block"
                >
                  Select Business
                </label>
                {!business && (
                  <p className="text-xs text-[#4A5B78] mt-0.5">
                    Choose a business first to view its services and take a walk-in token.
                  </p>
                )}
              </div>
              <select
                id="kioskBusinessSelect"
                value={business?._id || ''}
                onChange={(e) => {
                  const chosen = businesses.find((b) => b._id === e.target.value);
                  if (chosen) {
                    loadBusinessContext(chosen);
                  } else {
                    setBusiness(null);
                    setServices([]);
                    setSelectedServiceId('');
                    setTodayTokens([]);
                  }
                }}
                className="rounded-[14px] border-[1.5px] border-[#13294B] bg-[#F5EFE6] px-3.5 py-2 text-sm font-medium text-[#13294B]"
              >
                <option value="">-- Choose a business --</option>
                {businesses.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            {!business && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                {businesses.map((b) => (
                  <button
                    key={b._id}
                    type="button"
                    onClick={() => loadBusinessContext(b)}
                    className="nu-option bg-[#F5EFE6] text-left px-4 py-3.5 cursor-pointer"
                  >
                    <p className="font-semibold text-[#13294B] text-[15px]">{b.name}</p>
                    <p className="text-xs text-[#4A5B78] mt-0.5">
                      {b.address?.city || 'Select to view services & queue →'}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Only show Kiosk Banner + Token Form + Queue once a business is selected */}
        {business && (
          <>
            {/* Solid Terracotta Orange Kiosk Banner (shown while taking a token) */}
            {!issuedToken && (
              <div className="rounded-[26px] border-[1.5px] border-[#13294B] bg-[#E06D2B] p-6 sm:p-7 text-[#13294B]">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <Chip variant="orange" className="bg-[#E06D2B]">
                      SELF-SERVICE KIOSK
                    </Chip>
                    <h1 className="mt-2.5 text-[28px] sm:text-[34px] font-semibold tracking-[-0.02em] leading-tight text-[#13294B]">
                      {business.name}
                    </h1>
                    <p className="text-sm text-[#13294B]/90 mt-1">
                      Select your service, get your sequential token, and relax while we prepare for you.
                    </p>
                  </div>
                  <div className="rounded-[18px] border-[1.5px] border-[#13294B] bg-[#13294B] px-5 py-3 text-center text-[#F5EFE6] min-w-[148px] shrink-0">
                    <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#B9D3E0] block">
                      TODAY
                    </span>
                    <span className="mt-0.5 block font-mono text-[18px] font-medium uppercase">
                      {new Intl.DateTimeFormat('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      }).format(new Date())}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Main Content: If token generated -> Compact Single-Screen Digital Token Pass */}
            {issuedToken ? (
              <Ticket
                variant="cream"
                className="!p-0 shadow-[6px_6px_0_#13294B] overflow-hidden"
              >
                <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr]">
                  {/* Left Slate Stub */}
                  <div className="bg-[#3B7A9E] text-[#FFFFFF] p-6 sm:p-7 flex flex-col justify-between border-b-[1.5px] lg:border-b-0 lg:border-r-[2px] lg:border-dashed border-[#13294B]">
                    <div>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <Chip variant="slate" className="border-[#FFFFFF]/80 text-[#FFFFFF]">
                          ✓ Token Confirmed
                        </Chip>
                        <span className="font-mono text-xs text-[#F5EFE6]/85 truncate">
                          {business.name}
                        </span>
                      </div>

                      <p className="mt-5 font-mono text-xs uppercase tracking-[0.12em] text-[#F5EFE6]/85">
                        Your Token Number
                      </p>
                      <div className="font-mono text-6xl sm:text-7xl font-medium my-2 tracking-[-0.04em] text-[#FFFFFF]">
                        #{issuedToken.tokenNumber}
                      </div>
                      {issuedToken.queueDate && (
                        <p className="font-mono text-xs text-[#F5EFE6]/90">
                          {issuedToken.queueDate}
                        </p>
                      )}
                    </div>

                    <div className="mt-6 rounded-[14px] border-[1.5px] border-[#FFFFFF]/35 bg-[#13294B]/30 p-3.5 text-xs text-[#F5EFE6] leading-relaxed">
                      <span className="font-semibold block mb-0.5">Instructions</span>
                      Please take a seat in the lounge. Keep{' '}
                      <strong className="font-mono text-[#FFFFFF]">
                        #{issuedToken.tokenNumber}
                      </strong>{' '}
                      handy — you will be called when staff is available.
                    </div>
                  </div>

                  {/* Right Details & Live Tracker */}
                  <div className="p-6 sm:p-7 flex flex-col justify-between space-y-5">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div>
                        <span className="font-mono text-[11px] text-[#4A5B78] uppercase tracking-[0.08em] block">
                          Guest
                        </span>
                        <p className="text-sm font-semibold text-[#13294B] mt-0.5 truncate">
                          {issuedToken.guestName}
                        </p>
                        {issuedToken.guestPhone && (
                          <p className="text-xs text-[#4A5B78] truncate">
                            {issuedToken.guestPhone}
                          </p>
                        )}
                      </div>
                      <div>
                        <span className="font-mono text-[11px] text-[#4A5B78] uppercase tracking-[0.08em] block">
                          Status
                        </span>
                        <div className="mt-1">
                          <StatusChip status={issuedToken.status || 'waiting'} />
                        </div>
                      </div>
                      <div>
                        <span className="font-mono text-[11px] text-[#4A5B78] uppercase tracking-[0.08em] block">
                          Service
                        </span>
                        <p className="text-sm font-semibold text-[#13294B] mt-0.5 truncate">
                          {issuedToken.serviceId?.name || 'Standard Service'}
                        </p>
                        <p className="font-mono text-xs text-[#4A5B78]">
                          {issuedToken.serviceId?.duration}m • ₹{issuedToken.serviceId?.price}
                        </p>
                      </div>
                      <div>
                        <span className="font-mono text-[11px] text-[#4A5B78] uppercase tracking-[0.08em] block">
                          Issued At
                        </span>
                        <p className="font-mono text-sm font-medium text-[#13294B] mt-0.5">
                          {new Intl.DateTimeFormat('en-US', {
                            hour: '2-digit',
                            minute: '2-digit',
                          }).format(new Date(issuedToken.createdAt || Date.now()))}
                        </p>
                      </div>
                    </div>

                    {/* M10: Live Queue Position & Wait Estimate (Rule R8 / Decision D6) */}
                    <div className="rounded-[18px] border-[1.5px] border-[#13294B] bg-[#B9D3E0]/45 p-4">
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-mono text-xs font-medium text-[#13294B] uppercase tracking-[0.06em]">
                          Live Queue Tracker · Rule R8
                        </span>
                        {positionLoading && (
                          <span className="font-mono text-xs text-[#4A5B78]">Updating…</span>
                        )}
                      </div>
                      {queuePosition ? (
                        <div className="grid grid-cols-2 gap-3">
                          <div className="text-center rounded-[14px] border-[1.5px] border-[#13294B] bg-[#F5EFE6] p-3">
                            <p className="font-mono text-3xl font-medium text-[#13294B]">
                              {queuePosition.status === 'in-service'
                                ? 'NOW'
                                : queuePosition.position === 0
                                ? '✓'
                                : `#${queuePosition.position}`}
                            </p>
                            <p className="text-xs text-[#4A5B78] mt-1 font-medium">Your Position</p>
                          </div>
                          <div className="text-center rounded-[14px] border-[1.5px] border-[#13294B] bg-[#F5EFE6] p-3">
                            <p className="font-mono text-3xl font-medium text-[#3B7A9E]">
                              {queuePosition.estimatedWaitMinutes === 0
                                ? '~0'
                                : `~${queuePosition.estimatedWaitMinutes}`}
                            </p>
                            <p className="text-xs text-[#4A5B78] mt-1 font-medium">Est. Wait (min)</p>
                          </div>
                          <div className="col-span-2 text-center text-xs font-medium text-[#13294B] mt-0.5">
                            {queuePosition.tokensAhead === 0
                              ? "You're next! Please approach the counter."
                              : `${queuePosition.tokensAhead} token${queuePosition.tokensAhead !== 1 ? 's' : ''} ahead · ${queuePosition.activeStaffCount} staff active`}
                          </div>
                        </div>
                      ) : (
                        <div className="text-center text-[#4A5B78] text-sm py-2">
                          Loading your position…
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t-[2px] border-dashed border-[#13294B]">
                      <Button
                        variant="secondary"
                        className="flex-1 justify-center"
                        onClick={() => window.print()}
                      >
                        Print Slip
                      </Button>
                      <Button
                        variant="primary"
                        className="flex-1 justify-center"
                        onClick={handleReset}
                      >
                        + Issue Another Token
                      </Button>
                    </div>
                  </div>
                </div>
              </Ticket>
            ) : (
              /* Token Generation Form + Live Queue Sidebar */
              <div className="grid grid-cols-1 lg:grid-cols-[1.75fr_1fr] gap-6 items-start">
                {/* Left Form Card */}
                <Ticket variant="cream" className="!p-6 sm:!p-7">
                  <h2 className="text-[22px] font-semibold text-[#13294B] leading-tight">
                    Generate Walk-in Token
                  </h2>
                  <p className="text-sm text-[#4A5B78] mt-1 mb-5">
                    Fill in your details below to receive your daily sequential queue ticket.
                  </p>

                  <form onSubmit={handleGenerateToken} className="space-y-5">
                    {/* 1. Service Selection */}
                    <div>
                      <label className="block text-sm font-semibold text-[#13294B] mb-2.5">
                        1. Select Service <span className="text-[#E06D2B]">*</span>
                      </label>
                      {services.length === 0 ? (
                        <div className="rounded-[14px] border-[1.5px] border-[#13294B] bg-[#F7D5BF] px-4 py-3 text-sm font-medium text-[#13294B]">
                          No active services found for this business. Please contact the administrator.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {services.map((svc) => {
                            const isSelected = selectedServiceId === svc._id;
                            return (
                              <button
                                type="button"
                                key={svc._id}
                                onClick={() => setSelectedServiceId(svc._id)}
                                className={`nu-option text-left p-4 cursor-pointer ${
                                  isSelected
                                    ? 'bg-[#3B7A9E] text-[#FFFFFF]'
                                    : 'bg-[#F5EFE6] text-[#13294B]'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <h3
                                    className={`font-semibold text-sm ${
                                      isSelected ? 'text-[#FFFFFF]' : 'text-[#13294B]'
                                    }`}
                                  >
                                    {svc.name}
                                  </h3>
                                  <span
                                    className={`w-4 h-4 shrink-0 rounded-full border-[1.5px] flex items-center justify-center mt-0.5 ${
                                      isSelected
                                        ? 'border-[#FFFFFF] bg-[#FFFFFF]'
                                        : 'border-[#13294B]'
                                    }`}
                                  >
                                    {isSelected && (
                                      <span className="w-2 h-2 rounded-full bg-[#3B7A9E]" />
                                    )}
                                  </span>
                                </div>
                                <div
                                  className={`mt-2 flex items-center justify-between font-mono text-xs ${
                                    isSelected ? 'text-[#F5EFE6]' : 'text-[#4A5B78]'
                                  }`}
                                >
                                  <span>{svc.duration} mins</span>
                                  <span
                                    className={`font-medium ${
                                      isSelected ? 'text-[#FFFFFF]' : 'text-[#13294B]'
                                    }`}
                                  >
                                    ₹{svc.price}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* 2. Customer Info */}
                    <div className="pt-1">
                      <p className="text-sm font-semibold text-[#13294B] mb-2.5">
                        2. Customer Information
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input
                          label="Full Name *"
                          name="guestName"
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder="e.g. Sarah Connor"
                          required
                        />
                        <Input
                          label="Phone Number (Optional)"
                          name="guestPhone"
                          value={guestPhone}
                          onChange={(e) => setGuestPhone(e.target.value)}
                          placeholder="e.g. +91 98765 43210"
                        />
                      </div>
                      {user && (
                        <p className="mt-2 text-xs font-medium text-[#3B7A9E]">
                          Signed in as <strong className="text-[#13294B]">{user.name}</strong>. Token will be linked to your account.
                        </p>
                      )}
                    </div>

                    <TicketPerforation className="text-[#13294B] my-4" />

                    {/* Summary & Submit */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                      {selectedServiceObj ? (
                        <div className="text-sm text-[#4A5B78] text-left w-full sm:w-auto">
                          Selected:{' '}
                          <strong className="text-[#13294B]">{selectedServiceObj.name}</strong>{' '}
                          <span className="font-mono text-xs">
                            ({selectedServiceObj.duration}m • ₹{selectedServiceObj.price})
                          </span>
                        </div>
                      ) : (
                        <div className="text-sm text-[#4A5B78] w-full sm:w-auto">
                          Select a service to continue
                        </div>
                      )}
                      <Button
                        type="submit"
                        variant="primary"
                        size="md"
                        loading={submitting}
                        disabled={submitting || !business || services.length === 0}
                        className="w-full sm:w-auto whitespace-nowrap"
                      >
                        Issue My Token
                      </Button>
                    </div>
                  </form>
                </Ticket>

                {/* Live Queue Sidebar */}
                <div className="space-y-5">
                  <div className="rounded-[26px] border-[1.5px] border-[#13294B] bg-[#EFE6D8] p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-2 mb-4">
                      <div>
                        <h3 className="text-[18px] font-semibold text-[#13294B] leading-tight">
                          Today&apos;s Queue
                        </h3>
                        <p className="text-xs text-[#4A5B78] mt-0.5">Live tokens for today</p>
                      </div>
                      <Button
                        type="button"
                        variant="light"
                        size="sm"
                        onClick={() => refreshTodayQueue()}
                        disabled={loadingQueue}
                        className="!py-1 !px-3 text-xs"
                      >
                        {loadingQueue ? 'Refreshing...' : 'Refresh'}
                      </Button>
                    </div>

                    <div className="rounded-[18px] border-[1.5px] border-[#13294B] bg-[#E06D2B] px-4 py-3 text-[#13294B] mb-4">
                      <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em]">
                        NOW SERVING
                      </p>
                      <p className="mt-1 font-mono text-[32px] font-medium leading-none tracking-[-0.04em]">
                        {formatTwoDigit(activeNowToken?.tokenNumber)}
                      </p>
                    </div>

                    {todayTokens.length === 0 ? (
                      <div className="rounded-[16px] border-[1.5px] border-dashed border-[#13294B]/60 bg-[#F5EFE6] px-4 py-6 text-center">
                        <p className="text-sm font-semibold text-[#13294B]">
                          No tokens issued yet today.
                        </p>
                        <p className="text-xs text-[#4A5B78] mt-1">Be the first in line!</p>
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-0.5">
                        {todayTokens.map((t) => (
                          <div
                            key={t._id}
                            className="p-3 rounded-[16px] border-[1.5px] border-[#13294B] bg-[#F5EFE6] flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="h-9 w-9 shrink-0 rounded-[10px] border-[1.5px] border-[#13294B] bg-[#B9D3E0] text-[#13294B] font-mono font-medium text-sm flex items-center justify-center">
                                #{t.tokenNumber}
                              </span>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#13294B] leading-tight truncate">
                                  {t.guestName}
                                </p>
                                <p className="text-xs text-[#4A5B78] truncate">
                                  {t.serviceId?.name || 'Walk-in'}
                                </p>
                              </div>
                            </div>
                            <StatusChip status={t.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </PageWrapper>
  );
};

export default WalkInTokenPage;
