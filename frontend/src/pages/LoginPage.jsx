import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { loginUser } from '../services/authService';
import './AuthPages.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (!email.trim()) next.email = 'Email is required.';
    else if (!EMAIL_REGEX.test(email)) next.email = 'Enter a valid email address.';

    if (!password) next.password = 'Password is required.';
    else if (password.length < 6) next.password = 'Password must be at least 6 characters.';
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validate();
    setErrors(validationErrors);
    setServerError('');
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await loginUser({
        email: email.trim(),
        password,
      });

      if (data?.token && data?.user) {
        localStorage.setItem('krikbuzz_token', data.token);
        localStorage.setItem('krikbuzz_user', JSON.stringify(data.user));
      }

      navigate('/', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Unable to log in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container kb-auth">
      <Card className="kb-auth__card" padding="lg" elevated>
        <h1 className="kb-auth__title">Log in to Krikbuzz Live</h1>
        <p className="kb-auth__subtitle">Access predictions, fan chat, and match standings.</p>

        <form className="kb-auth__form" onSubmit={handleSubmit} noValidate>
          <div className="kb-field">
            <label htmlFor="login-email" className="kb-field__label">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              className="kb-field__input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
            {errors.email && <span className="kb-field__error">{errors.email}</span>}
          </div>

          <div className="kb-field">
            <label htmlFor="login-password" className="kb-field__label">
              Password
            </label>
            <div className="kb-field__password-wrap">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="kb-field__input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
              />
              <button
                type="button"
                className="kb-field__toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && <span className="kb-field__error">{errors.password}</span>}
          </div>

          {serverError && (
            <div className="kb-auth__error" role="alert">
              {serverError}
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" fullWidth disabled={isSubmitting}>
            {isSubmitting ? 'Logging in...' : 'Log in'}
          </Button>
        </form>

        <p className="kb-auth__footer">
          Don&apos;t have an account? <Link to="/signup">Sign up</Link>
        </p>
      </Card>
    </div>
  );
}
