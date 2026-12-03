import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import Chip from '../components/ui/Chip';
import Ticket, { TicketPerforation } from '../components/ui/Ticket';
import QueueCrowd from '../components/ui/QueueCrowd';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'customer',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Full name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters long';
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
      const result = await register(formData);
      if (result.success) {
        toast.success(`Account created! Welcome, ${result.user.name}`);
        if (result.user?.role === 'admin') {
          navigate('/business/profile?onboarding=1');
        } else {
          navigate('/dashboard');
        }
      } else {
        const msg = result.message || 'Registration failed';
        setFormError(msg);
        toast.error(msg);
      }
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Registration failed. Please try again.';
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
              <Chip variant="orange">NEW HERE</Chip>

              <h1 className="mt-5 text-[48px] xl:text-[56px] font-semibold tracking-[-0.03em] leading-[1.08] text-[#F5EFE6]">
                <span className="block">Skip the wait.</span>
                <span className="inline-block mt-2 rounded-[18px] border-[1.5px] border-[#F5EFE6]/30 bg-[#3B7A9E] px-5 py-1 text-[#FFFFFF]">
                  Start in seconds.
                </span>
              </h1>

              <p className="mt-5 text-[17px] leading-[1.45] text-[#B9D3E0] max-w-[400px]">
                One account for booking slots and tracking your turn.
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
              <div className="overflow-y-auto overflow-x-hidden min-h-0 px-6 py-4">
                <h2 className="text-[26px] font-semibold tracking-[-0.02em] leading-tight text-[#13294B]">
                  Create an account
                </h2>

                {formError && (
                  <div
                    role="alert"
                    className="mt-2.5 rounded-[14px] border-[1.5px] border-[#13294B] bg-[#F7D5BF] px-3.5 py-2 text-sm font-medium text-[#13294B]"
                  >
                    {formError}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-3 space-y-2.5">
                  <Input
                    label="Full name"
                    name="name"
                    type="text"
                    placeholder="Jane Doe"
                    value={formData.name}
                    onChange={handleChange}
                    error={errors.name}
                    className="!py-[9px]"
                    autoComplete="name"
                  />

                  <Input
                    label="Email address"
                    name="email"
                    type="email"
                    placeholder="jane@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    error={errors.email}
                    className="!py-[9px]"
                    autoComplete="email"
                  />

                  <Input
                    label="Password"
                    name="password"
                    type="password"
                    placeholder="At least 6 characters"
                    value={formData.password}
                    onChange={handleChange}
                    error={errors.password}
                    className="!py-[9px]"
                    autoComplete="new-password"
                  />

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="role"
                      className="text-sm font-medium text-[#13294B]"
                    >
                      Account role
                    </label>
                    <select
                      id="role"
                      name="role"
                      value={formData.role}
                      onChange={handleChange}
                      className="w-full rounded-[14px] border-[1.5px] border-[#13294B] bg-[#F5EFE6] px-[14px] py-[9px] text-[15px] text-[#13294B]"
                    >
                      <option value="customer">
                        Customer (book and track appointments)
                      </option>
                      <option value="staff">
                        Staff member (manage assigned queues)
                      </option>
                      <option value="admin">
                        Business admin (full management)
                      </option>
                    </select>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    className="w-full mt-1 !py-2.5"
                    loading={loading}
                  >
                    Create account
                  </Button>
                </form>

                <TicketPerforation className="text-[#13294B] my-3" />

                <p className="text-center text-sm text-[#4A5B78]">
                  Already registered?{' '}
                  <Link
                    to="/login"
                    className="font-semibold text-[#13294B] underline underline-offset-4 hover:text-[#3B7A9E]"
                  >
                    Sign in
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

export default RegisterPage;
