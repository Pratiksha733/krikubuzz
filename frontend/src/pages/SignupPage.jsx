import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { signupUser } from '../services/authService';
import './AuthPages.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SignupPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (!name.trim()) next.name = 'Name is required.';
    if (!email.trim()) next.email = 'Email is required.';
    else if (!EMAIL_REGEX.test(email)) next.email = 'Enter a valid email address.';

    if (!password) next.password = 'Password is required.';
    else if (password.length < 6) next.password = 'Password must be at least 6 characters.';

    if (!confirmPassword) next.confirmPassword = 'Confirm your password.';
    else if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';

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
      const data = await signupUser({
        name: name.trim(),
        email: email.trim(),
        password,
      });

      if (data?.token && data?.user) {
        localStorage.setItem('krikbuzz_token', data.token);
        localStorage.setItem('krikbuzz_user', JSON.stringify(data.user));
      }

      navigate('/', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Unable to create account. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container kb-auth">
      <Card className="kb-auth__card" padding="lg" elevated>
        <h1 className="kb-auth__title">Create your account</h1>
        <p className="kb-auth__subtitle">Join Krikbuzz Live to compete on the leaderboard.</p>

        <form className="kb-auth__form" onSubmit={handleSubmit} noValidate>
          <div className="kb-field">
            <label htmlFor="signup-name" className="kb-field__label">
              Full Name
            </label>
            <input
              id="signup-name"
              type="text"
              className="kb-field__input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              autoComplete="name"
            />
            {errors.name && <span className="kb-field__error">{errors.name}</span>}
          </div>

          <div className="kb-field">
            <label htmlFor="signup-email" className="kb-field__label">
              Email
            </label>
            <input
              id="signup-email"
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
            <label htmlFor="signup-password" className="kb-field__label">
              Password
            </label>
            <div className="kb-field__password-wrap">
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                className="kb-field__input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                autoComplete="new-password"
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

          <div className="kb-field">
            <label htmlFor="signup-confirm" className="kb-field__label">
              Confirm Password
            </label>
            <input
              id="signup-confirm"
              type={showPassword ? 'text' : 'password'}
              className="kb-field__input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              autoComplete="new-password"
            />
            {errors.confirmPassword && (
              <span className="kb-field__error">{errors.confirmPassword}</span>
            )}
          </div>

          {serverError && (
            <div className="kb-auth__error" role="alert">
              {serverError}
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" fullWidth disabled={isSubmitting}>
            {isSubmitting ? 'Creating Account...' : 'Create Account'}
          </Button>
        </form>

        <p className="kb-auth__footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </Card>
    </div>
  );
}
