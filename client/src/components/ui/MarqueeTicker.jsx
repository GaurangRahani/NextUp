const defaultServices = [
  'Haircut & Styling',
  'Beard Trim & Grooming',
  'Deep Cleansing Facial',
  'Hair Coloring',
  'Head & Shoulder Massage',
];

const MarqueeTicker = ({ items = defaultServices, className = '' }) => {
  const list = items.length ? items : defaultServices;
  const line = list.map((item) => String(item).toUpperCase()).join('  /  ') + '  /  ';

  return (
    <div
      className={`nu-marquee overflow-hidden rounded-full border-[1.5px] border-[#13294B] bg-[#13294B] text-[#F5EFE6] py-3 ${className}`}
      aria-label="Available services"
    >
      <div className="nu-marquee-track font-mono text-[17px] font-normal tracking-[0.06em] whitespace-nowrap">
        <span className="px-4">{line}</span>
        <span className="px-4" aria-hidden="true">
          {line}
        </span>
      </div>
    </div>
  );
};

export default MarqueeTicker;
