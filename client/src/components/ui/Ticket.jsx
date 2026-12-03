const variants = {
  slate: 'bg-[#3B7A9E] text-[#FFFFFF]',
  orange: 'bg-[#E06D2B] text-[#13294B]',
  cream: 'bg-[#EFE6D8] text-[#13294B]',
};

export const TicketPerforation = ({ className = '' }) => (
  <div className={`relative my-5 flex items-center -mx-6 ${className}`} aria-hidden="true">
    <span className="h-[30px] w-[30px] shrink-0 rounded-full bg-[#F5EFE6] border-[1.5px] border-[#13294B] -ml-[15px]" />
    <span className="flex-1 border-t-[3px] border-dashed border-current mx-1" />
    <span className="h-[30px] w-[30px] shrink-0 rounded-full bg-[#F5EFE6] border-[1.5px] border-[#13294B] -mr-[15px]" />
  </div>
);

const Ticket = ({ variant = 'cream', children, className = '', ...rest }) => (
  <div
    className={`relative overflow-hidden rounded-[26px] border-[1.5px] border-[#13294B] p-6 ${
      variants[variant] || variants.cream
    } ${className}`}
    {...rest}
  >
    {children}
  </div>
);

export default Ticket;
