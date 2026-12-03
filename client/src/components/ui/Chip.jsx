const variants = {
  outline: 'bg-transparent text-[#13294B] border-[#13294B]',
  cream: 'bg-[#EFE6D8] text-[#13294B] border-[#13294B]',
  beige: 'bg-[#F5EFE6] text-[#13294B] border-[#13294B]',
  orange: 'bg-[#E06D2B] text-[#13294B] border-[#13294B]',
  'orange-tint': 'bg-[#F7D5BF] text-[#13294B] border-[#13294B]',
  slate: 'bg-[#3B7A9E] text-[#FFFFFF] border-[#13294B]',
  navy: 'bg-[#13294B] text-[#F5EFE6] border-[#13294B]',
};

const Chip = ({ variant = 'outline', children, className = '', ...rest }) => (
  <span
    className={`inline-flex items-center rounded-full border-[1.5px] px-3 py-1 font-mono text-[12px] font-medium uppercase tracking-[0.06em] leading-none ${
      variants[variant] || variants.outline
    } ${className}`}
    {...rest}
  >
    {children}
  </span>
);

export default Chip;
