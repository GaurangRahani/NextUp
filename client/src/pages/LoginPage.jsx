import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import Chip from '../components/ui/Chip';
import Ticket, { TicketPerforation } from '../components/ui/Ticket';
import QueueCrowd from '../components/ui/QueueCrowd';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

const LoginPage = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/dashboard';

  const validate = () => {
    const newErrors = {};
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formError) setFormError('');
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setFormError('');
    try {
      const result = await login(formData.email, formData.password);
      if (result.success) {
        toast.success(`Welcome back, ${result.user.name}!`);
        navigate(from, { replace: true });
      } else {
        const msg = result.message || 'Incorrect email or password.';
        setFormError(msg);
        toast.error(msg);
      }
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Incorrect email or password.';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-[#F5EFE6] text-[#13294B]">
      {/* Top Bar */}
      <header className="shrink-0 w-full border-b-[1.5px] border-[#13294B]/25">
        <div className="max-w-[1200px] w-full mx-auto px-6 sm:px-8 py-3 flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="inline-flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-[11px] bg-[#3B7A9E] border-[1.5px] border-[#13294B]">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 7l5 5-5 5" />
                <path d="M13 7l5 5-5 5" />
              </svg>
            </span>
            <span className="text-[22px] font-semibold tracking-[-0.02em] text-[#13294B]">
              NextUp
            </span>
          </Link>

          <nav className="flex items-center gap-2.5 sm:gap-3" aria-label="Account actions">
            <Link
              to="/register"
              className="inline-flex items-center justify-center font-semibold nu-btn bg-[#E06D2B] text-[#13294B] px-4 py-1.5 text-sm whitespace-nowrap"
            >
              Sign up
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center justify-center font-semibold nu-btn bg-[#3B7A9E] text-[#FFFFFF] px-4 py-1.5 text-sm whitespace-nowrap"
            >
              Sign in
            </Link>
            <Link
              to="/walk-in"
              className="hidden sm:inline-flex items-center justify-center font-semibold nu-btn bg-[#EFE6D8] text-[#13294B] px-4 py-1.5 text-sm whitespace-nowrap"
            >
              Take a token →
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 min-h-0 flex items-center justify-center px-6 sm:px-8 py-4 overflow-hidden">
        <div className="max-w-[1160px] w-full h-full grid grid-cols-1 lg:grid-cols-[1.08fr_1fr] gap-8 lg:gap-12 items-center min-h-0">
          {/* Left Navy Container: Centered Big Copy + Bottom Queue Crowd */}
          <section className="hidden lg:flex flex-col justify-between h-full max-h-[calc(100vh-6rem)] rounded-[28px] border-[1.5px] border-[#13294B] bg-[#13294B] text-[#F5EFE6] overflow-hidden shadow-[6px_6px_0_#3B7A9E]">
            <div className="flex-1 flex flex-col items-center justify-center text-center px-8 pt-8 pb-4">
              <Chip variant="orange">WELCOME BACK</Chip>

              <h1 className="mt-5 text-[48px] xl:text-[56px] font-semibold tracking-[-0.03em] leading-[1.08] text-[#F5EFE6]">
                <span className="block">Your turn,</span>
                <span className="inline-block mt-2 rounded-[18px] border-[1.5px] border-[#F5EFE6]/30 bg-[#3B7A9E] px-5 py-1 text-[#FFFFFF]">
                  right on time.
                </span>
              </h1>

              <p className="mt-5 text-[17px] leading-[1.45] text-[#B9D3E0] max-w-[400px]">
                Sign in to see your slot and your place in line.
              </p>
            </div>

            <div className="px-8 pb-0">
              <QueueCrowd onDark />
            </div>
          </section>

          {/* Right Cream Ticket Card (independent vertical scroll inside card if viewport is short) */}
          <div className="w-full flex justify-center min-h-0">
            <Ticket
              variant="cream"
              className="!p-0 w-full max-w-[420px] max-h-[calc(100vh-6rem)] flex flex-col shadow-[6px_6px_0_#13294B]"
            >
              <div className="overflow-y-auto overflow-x-hidden min-h-0 px-6 py-5">
                <h2 className="text-[28px] font-semibold tracking-[-0.02em] leading-tight text-[#13294B]">
                  Sign in
                </h2>

                {formError && (
                  <div
                    role="alert"
                    className="mt-3.5 rounded-[14px] border-[1.5px] border-[#13294B] bg-[#F7D5BF] px-3.5 py-2.5 text-sm font-medium text-[#13294B]"
                  >
                    {formError}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
                  <Input
                    label="Email address"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    error={errors.email}
                    autoComplete="email"
                  />

                  <Input
                    label="Password"
                    name="password"
                    type="password"
                    placeholder="Your password"
                    value={formData.password}
                    onChange={handleChange}
                    error={errors.password}
                    autoComplete="current-password"
                  />

                  <Button
                    type="submit"
                    variant="primary"
                    className="w-full mt-1"
                    loading={loading}
                  >
                    Sign in
                  </Button>
                </form>

                <TicketPerforation className="text-[#13294B] my-4" />

                <p className="text-center text-sm text-[#4A5B78]">
                  No account?{' '}
                  <Link
                    to="/register"
                    className="font-semibold text-[#13294B] underline underline-offset-4 hover:text-[#3B7A9E]"
                  >
                    Create one
                  </Link>
                </p>
              </div>
            </Ticket>
          </div>
        </div>
      </main>
    </div>
  );
};

export default LoginPage;
