import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import Chip from '../components/ui/Chip';
import Ticket, { TicketPerforation } from '../components/ui/Ticket';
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
      <header className="shrink-0 max-w-[1140px] w-full mx-auto px-6 sm:px-10 pt-5 pb-1 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <span className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] bg-[#3B7A9E] border-[1.5px] border-[#13294B]">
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
      </header>

      <main className="flex-1 min-h-0 flex items-center justify-center px-6 sm:px-10 py-4 overflow-hidden">
        <div className="max-w-[1060px] w-full grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center max-h-full">
          {/* Left Slate Ticket Card (independent scroll if viewport is short) */}
          <div className="w-full flex justify-center lg:justify-start min-h-0">
            <Ticket
              variant="slate"
              className="!p-0 w-full max-w-[420px] max-h-[calc(100vh-5.5rem)] flex flex-col shadow-[6px_6px_0_#13294B]"
            >
              <div className="overflow-y-auto min-h-0 px-6 py-5">
                <h1 className="text-[26px] font-semibold tracking-[-0.02em] leading-tight text-[#FFFFFF]">
                  Create an account
                </h1>

                {formError && (
                  <div
                    role="alert"
                    className="mt-3 rounded-[14px] border-[1.5px] border-[#13294B] bg-[#F7D5BF] px-3.5 py-2 text-sm font-medium text-[#13294B]"
                  >
                    {formError}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                  <Input
                    label="Full name"
                    name="name"
                    type="text"
                    placeholder="Jane Doe"
                    value={formData.name}
                    onChange={handleChange}
                    error={errors.name}
                    labelClassName="text-[#FFFFFF]"
                    className="!py-[10px]"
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
                    labelClassName="text-[#FFFFFF]"
                    className="!py-[10px]"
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
                    labelClassName="text-[#FFFFFF]"
                    className="!py-[10px]"
                    autoComplete="new-password"
                  />

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="role"
                      className="text-sm font-medium text-[#FFFFFF]"
                    >
                      Account role
                    </label>
                    <select
                      id="role"
                      name="role"
                      value={formData.role}
                      onChange={handleChange}
                      className="w-full rounded-[14px] border-[1.5px] border-[#13294B] bg-[#F5EFE6] px-[14px] py-[10px] text-[15px] text-[#13294B]"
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
                    className="w-full mt-1"
                    loading={loading}
                  >
                    Create account
                  </Button>
                </form>

                <TicketPerforation className="text-[#FFFFFF] my-4" />

                <p className="text-center text-sm text-[#FFFFFF]">
                  Already registered?{' '}
                  <Link
                    to="/login"
                    className="font-semibold text-[#FFFFFF] underline underline-offset-4 hover:text-[#F7D5BF]"
                  >
                    Sign in
                  </Link>
                </p>
              </div>
            </Ticket>
          </div>

          {/* Right Hero Copy */}
          <div className="hidden lg:block min-w-0">
            <Chip variant="orange">NEW HERE</Chip>

            <h1 className="mt-4 text-[48px] xl:text-[56px] font-semibold tracking-[-0.03em] leading-[1.08] text-[#13294B]">
              Skip the wait.
            </h1>

            <p className="mt-4 text-[17px] leading-[1.45] text-[#4A5B78] max-w-[390px]">
              One account for booking slots and tracking your turn.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default RegisterPage;
