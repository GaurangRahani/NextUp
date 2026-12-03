import Chip from './Chip';

const statusConfig = {
  scheduled: { label: 'CONFIRMED', variant: 'slate' },
  confirmed: { label: 'CONFIRMED', variant: 'slate' },
  completed: { label: 'COMPLETED', variant: 'navy' },
  cancelled: { label: 'CANCELLED', variant: 'orange-tint' },
  waiting: { label: 'WAITING', variant: 'slate' },
  called: { label: 'CALLED', variant: 'orange' },
  'in-service': { label: 'IN SERVICE', variant: 'orange' },
  'no-show': { label: 'NO-SHOW', variant: 'cream' },
};

const StatusChip = ({ status, label, className = '' }) => {
  const key = String(status || '').toLowerCase();
  const cfg = statusConfig[key] || {
    label: String(status || 'STATUS').toUpperCase(),
    variant: 'outline',
  };

  return (
    <Chip variant={cfg.variant} className={className}>
      {label || cfg.label}
    </Chip>
  );
};

export default StatusChip;
