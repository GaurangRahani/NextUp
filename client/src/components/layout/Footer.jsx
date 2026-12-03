const Footer = () => (
  <footer className="border-t-[1.5px] border-[#13294B] bg-[#EFE6D8] mt-10">
    <div className="max-w-[1160px] mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-mono uppercase tracking-[0.06em] text-[#4A5B78]">
      <span>NextUp · Appointments &amp; Live Queue</span>
      <span>{new Date().getFullYear()}</span>
    </div>
  </footer>
);

export default Footer;
