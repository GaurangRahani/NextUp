import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import PageWrapper from '../components/layout/PageWrapper';
import StatusChip from '../components/ui/StatusChip';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import useToast from '../hooks/useToast';
import useAuth from '../hooks/useAuth';
import { queueApi } from '../api/queueApi';
import { getCurrentBusiness } from '../api/businessApi';

// Rule R5 — Allowed status transitions
const ALLOWED_TRANSITIONS = {
  waiting: ['called', 'cancelled'],
  called: ['in-service', 'no-show'],
  'in-service': ['completed'],
  completed: [],
  cancelled: [],
  'no-show': [],
};

// Label + Button variant for each action button
const ACTION_CONFIG = {
  called: { label: 'Call', variant: 'primary' },
  'in-service': { label: 'Start Service', variant: 'default' },
  completed: { label: 'Complete', variant: 'primary' },
  'no-show': { label: 'No-Show', variant: 'light' },
  cancelled: { label: 'Cancel', variant: 'default' },
};

const SUMMARY_CARDS = [
  { label: 'Waiting', key: 'waiting', cardClass: 'bg-[#EFE6D8] text-[#13294B]' },
  { label: 'Called', key: 'called', cardClass: 'bg-[#E06D2B] text-[#13294B]' },
  { label: 'In service', key: 'in-service', cardClass: 'bg-[#3B7A9E] text-white' },
  { label: 'Completed', key: 'completed', cardClass: 'bg-[#13294B] text-[#F5EFE6]' },
  { label: 'Cancelled', key: 'cancelled', cardClass: 'bg-[#F7D5BF] text-[#13294B]' },
  { label: 'No-show', key: 'no-show', cardClass: 'bg-[#EFE6D8] text-[#13294B]' },
];

const FILTER_TABS = [
  { label: 'All', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Waiting', value: 'waiting' },
  { label: 'Called', value: 'called' },
  { label: 'In service', value: 'in-service' },
  { label: 'Completed', value: 'completed' },
  { label: 'Cancelled', value: 'cancelled' },
  { label: 'No-show', value: 'no-show' },
];

const QueueDashboardPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const [business, setBusiness] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Fetch business profile
  useEffect(() => {
    const fetchBusiness = async () => {
      try {
        const res = await getCurrentBusiness();
        if (res.success && res.data) setBusiness(res.data);
      } catch {
        toastRef.current.error('Could not load business profile');
      }
    };
    fetchBusiness();
  }, []);

  // Fetch queue dashboard
  const loadDashboard = useCallback(async ({ silent = false } = {}) => {
    if (!business?._id) return;
    try {
      if (!silent) setLoading(true);
      const res = await queueApi.getQueueDashboard(business._id, selectedDate);
      if (res.success) setDashboard(res.data);
    } catch {
      if (!silent) toastRef.current.error('Failed to load queue dashboard');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [business, selectedDate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Auto-refresh every 15s for today's live queue (M10 / Rule R8)
  useEffect(() => {
    if (!business?._id || selectedDate !== todayStr) return;
    const intervalId = setInterval(() => {
      loadDashboard({ silent: true });
    }, 15000);
    return () => clearInterval(intervalId);
  }, [business, selectedDate, todayStr, loadDashboard]);

  // Status transition handler
  const handleStatusUpdate = async (token, newStatus) => {
    setUpdatingId(token._id);
    try {
      const res = await queueApi.updateTokenStatus(token._id, newStatus);
      if (res.success) {
        toast.success(`Token #${token.tokenNumber} → ${newStatus}`);
        loadDashboard();
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update status';
      toast.error(msg);
    } finally {
      setUpdatingId(null);
    }
  };

  // Filter tokens by selected status tab
  const filteredTokens = useMemo(() => {
    if (!dashboard?.tokens) return [];
    if (statusFilter === 'all') return dashboard.tokens;
    if (statusFilter === 'active')
      return dashboard.tokens.filter((t) =>
        ['waiting', 'called', 'in-service'].includes(t.status)
      );
    return dashboard.tokens.filter((t) => t.status === statusFilter);
  }, [dashboard, statusFilter]);

  const summary = dashboard?.summary || {};

  const canAct = user?.role === 'admin' || user?.role === 'staff';

  return (
    <PageWrapper
      title="Queue dashboard"
      subtitle={`${business?.name || 'Loading…'} · Live queue management`}
      action={
        <div className="flex items-center gap-3 flex-wrap">
          <input
            type="date"
            aria-label="Queue date"
            value={selectedDate}
            max={todayStr}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-full border-[1.5px] border-[#13294B] bg-[#F5EFE6] px-4 py-2 font-mono text-xs sm:text-sm text-[#13294B] focus:outline-none"
          />
          <Button variant="default" size="sm" onClick={loadDashboard} disabled={loading}>
            {loading ? 'Refreshing…' : 'Refresh'}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Summary cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {SUMMARY_CARDS.map(({ label, key, cardClass }) => {
            const isActiveFilter = statusFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(isActiveFilter ? 'all' : key)}
                className={`rounded-[20px] border-[1.5px] border-[#13294B] px-4 py-5 text-center cursor-pointer transition-transform hover:-translate-y-0.5 ${cardClass} ${
                  isActiveFilter ? 'shadow-[0_4px_0_#13294B]' : ''
                }`}
              >
                <div className="font-mono text-[28px] font-bold leading-none">
                  {summary[key] ?? 0}
                </div>
                <div className="text-[13px] font-semibold mt-2">{label}</div>
              </button>
            );
          })}
        </div>

        {/* R5 Info banner */}
        <div className="rounded-[16px] border-[1.5px] border-[#13294B] bg-[#EFE6D8] px-5 py-3.5 text-[13px] text-[#13294B] leading-relaxed">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#4A5B78] mr-2">
            Rule R5
          </span>
          <strong className="font-semibold">Allowed transitions:</strong>{' '}
          waiting → called / cancelled · called → in-service / no-show · in-service → completed. All
          other transitions are rejected (400).
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2.5 flex-wrap">
          {FILTER_TABS.map(({ label, value }) => (
            <button
              key={value}
              type="button"
              onClick={() => setStatusFilter(value)}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold border-[1.5px] border-[#13294B] transition-all cursor-pointer ${
                statusFilter === value
                  ? 'bg-[#E06D2B] text-[#13294B] shadow-[0_2px_0_#13294B]'
                  : 'bg-[#EFE6D8] text-[#13294B] hover:bg-[#F5EFE6]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Token table */}
        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner size="lg" />
          </div>
        ) : filteredTokens.length === 0 ? (
          <div className="text-center py-16 rounded-[22px] border-[1.5px] border-[#13294B] bg-[#EFE6D8] p-8">
            <p className="text-sm font-semibold text-[#13294B]">No tokens found for this filter.</p>
            <p className="text-xs text-[#4A5B78] mt-1">
              Walk-in tokens for this date and status filter will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[22px] border-[1.5px] border-[#13294B] bg-[#EFE6D8]">
            <table className="min-w-full divide-y-[1.5px] divide-[#13294B] text-sm">
              <thead className="bg-[#EFE6D8]">
                <tr>
                  <th className="px-4 py-3.5 text-left font-mono text-[11px] font-medium text-[#4A5B78] uppercase tracking-[0.12em]">
                    #
                  </th>
                  <th className="px-4 py-3.5 text-left font-mono text-[11px] font-medium text-[#4A5B78] uppercase tracking-[0.12em]">
                    Guest
                  </th>
                  <th className="px-4 py-3.5 text-left font-mono text-[11px] font-medium text-[#4A5B78] uppercase tracking-[0.12em]">
                    Service
                  </th>
                  <th className="px-4 py-3.5 text-left font-mono text-[11px] font-medium text-[#4A5B78] uppercase tracking-[0.12em]">
                    Status
                  </th>
                  {canAct && (
                    <th className="px-4 py-3.5 text-left font-mono text-[11px] font-medium text-[#4A5B78] uppercase tracking-[0.12em]">
                      Served By
                    </th>
                  )}
                  <th className="px-4 py-3.5 text-right font-mono text-[11px] font-medium text-[#4A5B78] uppercase tracking-[0.12em]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y-[1.5px] divide-[#13294B] bg-[#F5EFE6]">
                {filteredTokens.map((token) => {
                  const nextStatuses = ALLOWED_TRANSITIONS[token.status] || [];
                  const isUpdating = updatingId === token._id;

                  return (
                    <tr
                      key={token._id}
                      className={`transition-colors hover:bg-[#EFE6D8] ${
                        token.status === 'in-service'
                          ? 'bg-[#B9D3E0]/25'
                          : token.status === 'called'
                          ? 'bg-[#F7D5BF]/25'
                          : ''
                      }`}
                    >
                      {/* Token number */}
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center justify-center rounded-[10px] bg-[#3B7A9E] px-2.5 py-1 font-mono text-xs font-bold text-white">
                          #{token.tokenNumber}
                        </span>
                      </td>

                      {/* Guest info */}
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-[#13294B]">{token.guestName}</p>
                        {token.guestPhone && (
                          <p className="font-mono text-xs text-[#4A5B78] mt-0.5">
                            {token.guestPhone}
                          </p>
                        )}
                      </td>

                      {/* Service */}
                      <td className="px-4 py-3.5 text-[#13294B]">
                        <p className="font-medium">{token.serviceId?.name || '—'}</p>
                        {token.serviceId?.duration && (
                          <p className="font-mono text-xs text-[#4A5B78] mt-0.5">
                            {token.serviceId.duration} min
                          </p>
                        )}
                      </td>

                      {/* Status badge */}
                      <td className="px-4 py-3.5">
                        <StatusChip status={token.status} />
                      </td>

                      {/* Served by (admin/staff only) */}
                      {canAct && (
                        <td className="px-4 py-3.5 font-mono text-xs text-[#4A5B78]">
                          {token.servedBy?.name || '—'}
                        </td>
                      )}

                      {/* Action buttons */}
                      <td className="px-4 py-3.5 text-right">
                        {canAct && nextStatuses.length > 0 ? (
                          <div className="flex gap-2 justify-end flex-wrap">
                            {nextStatuses.map((ns) => {
                              const cfg = ACTION_CONFIG[ns];
                              if (!cfg) return null;
                              return (
                                <Button
                                  key={ns}
                                  variant={cfg.variant}
                                  size="sm"
                                  disabled={isUpdating}
                                  onClick={() => handleStatusUpdate(token, ns)}
                                >
                                  {isUpdating ? '…' : cfg.label}
                                </Button>
                              );
                            })}
                          </div>
                        ) : (
                          <span className="font-mono text-xs text-[#4A5B78]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageWrapper>
  );
};

export default QueueDashboardPage;

