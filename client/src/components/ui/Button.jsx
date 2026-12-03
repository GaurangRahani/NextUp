import { forwardRef } from 'react';

const variants = {
  default: 'nu-btn bg-[#3B7A9E] text-[#FFFFFF]',
  primary: 'nu-btn bg-[#E06D2B] text-[#13294B]',
  light: 'nu-btn bg-[#F5EFE6] text-[#13294B]',
  secondary: 'nu-btn bg-[#EFE6D8] text-[#13294B]',
  danger: 'nu-btn bg-[#F7D5BF] text-[#13294B]',
  ghost: 'nu-btn-ghost bg-transparent text-[#13294B]',
};

const sizes = {
  sm: 'px-4 py-1.5 text-sm',
  md: 'px-5 py-2.5 text-[15px]',
  lg: 'px-6 py-3 text-[15px]',
};

const Button = forwardRef(
  (
    {
      children,
      variant = 'default',
      size = 'md',
      loading = false,
      disabled = false,
      className = '',
      type = 'button',
      ...rest
    },
    ref
  ) => {
    const variantClass = variants[variant] || variants.default;
    const sizeClass = sizes[size] || sizes.md;

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={`inline-flex items-center justify-center gap-2 font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none ${variantClass} ${sizeClass} ${className}`}
        {...rest}
      >
        {loading && (
          <svg
            className="animate-spin h-4 w-4 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-30"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-85"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
            />
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
export default Button;
