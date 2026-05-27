import React, { useState } from 'react';
import { Mail, Lock, LogIn, AlertCircle } from 'lucide-react';
import GlassCard from '../components/GlassCard';

const Login = ({ onLoginSuccess, onToggleRegister }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const resData = await response.json();

      if (!response.ok) {
        throw new Error(resData.message || 'Login failed. Please verify credentials.');
      }

      onLoginSuccess(resData.data.user, resData.data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '80vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative'
      }}
    >
      <GlassCard
        style={{ width: '100%', maxWidth: '440px' }}
        title="Welcome to LPU DevOps"
        subtitle="Sign in to authenticate and access the deployment pipeline panel."
        hoverEffect={false}
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {error && (
            <div
              style={{
                backgroundColor: 'rgba(244, 63, 94, 0.1)',
                border: '1px solid hsl(var(--danger))',
                borderRadius: '8px',
                padding: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '0.85rem',
                color: 'hsl(var(--danger))'
              }}
            >
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* Email input */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'hsl(var(--text-secondary))' }}>
              Corporate Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <Mail
                size={18}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'hsl(var(--text-muted))'
                }}
              />
              <input
                type="email"
                className="form-input"
                placeholder="developer@lpu.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{ paddingLeft: '40px' }}
              />
            </div>
          </div>

          {/* Password Input */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'hsl(var(--text-secondary))' }}>
              Secret Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock
                size={18}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'hsl(var(--text-muted))'
                }}
              />
              <input
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ paddingLeft: '40px' }}
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{
              justifyContent: 'center',
              marginTop: '8px',
              padding: '12px',
              opacity: loading ? 0.7 : 1,
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? (
              <span>Authenticating Session...</span>
            ) : (
              <>
                <LogIn size={18} />
                <span>Verify Credentials</span>
              </>
            )}
          </button>

          {/* Seeding credentials tip */}
          <div
            style={{
              padding: '10px',
              borderRadius: '6px',
              fontSize: '0.75rem',
              backgroundColor: 'rgba(59, 130, 246, 0.05)',
              border: '1px dashed rgba(59, 130, 246, 0.2)',
              color: 'hsl(var(--info))',
              lineHeight: '1.4'
            }}
          >
            <strong>System Seed Account:</strong> admin@devops.lpu.in / admin123 (full admin credentials).
          </div>

          {/* Toggle register */}
          <div style={{ textAlign: 'center', fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', marginTop: '12px' }}>
            Don't have a developer pipeline profile?{' '}
            <button
              type="button"
              onClick={onToggleRegister}
              style={{
                background: 'none',
                border: 'none',
                color: 'hsl(var(--primary))',
                fontWeight: 600,
                cursor: 'pointer',
                textDecoration: 'underline'
              }}
            >
              Sign Up here
            </button>
          </div>
        </form>
      </GlassCard>
    </div>
  );
};

export default Login;
