const PageWrapper = ({ title, subtitle, eyebrow, action, children, className = '' }) => (
  <main className={`w-full max-w-[1160px] mx-auto ${className}`}>
    {(title || eyebrow || action) && (
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          {eyebrow && <div className="mb-2">{eyebrow}</div>}
          {title && (
            <h1 className="text-[34px] sm:text-[44px] font-semibold leading-[1.08] tracking-[-0.02em] text-[#13294B]">
              {title}
            </h1>
          )}
          {subtitle && (
            <p className="mt-1.5 text-[15px] text-[#4A5B78]">{subtitle}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    )}
    {children}
  </main>
);

export default PageWrapper;
