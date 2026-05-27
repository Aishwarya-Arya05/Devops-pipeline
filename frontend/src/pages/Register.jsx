import React, { useState } from 'react';
import { Mail, Lock, User, PlusCircle, AlertCircle, Shield } from 'lucide-react';
import GlassCard from '../components/GlassCard';

const Register = ({ onRegisterSuccess, onToggleLogin }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('developer');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, password, role }),
      });

      const resData = await response.json();

      if (!response.ok) {
        throw new Error(resData.message || 'Registration failed. Try checking unique constraints.');
      }

      onRegisterSuccess(resData.data.user, resData.data.token);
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
        style={{ width: '100%', maxWidth: '460px' }}
        title="Pipeline Enrollment"
        subtitle="Create a new developer profile to manage containerised environments."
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

          {/* Full name input */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'hsl(var(--text-secondary))' }}>
              Full Name
            </label>
            <div style={{ position: 'relative' }}>
              <User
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
                type="text"
                className="form-input"
                placeholder="Aishwarya Arya"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                style={{ paddingLeft: '40px' }}
              />
            </div>
          </div>

          {/* Email input */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'hsl(var(--text-secondary))' }}>
              Email Address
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
              Security Password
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

          {/* Role Picker */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'hsl(var(--text-secondary))' }}>
              Access Authorization Level
            </label>
            <div style={{ position: 'relative' }}>
              <Shield
                size={18}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'hsl(var(--text-muted))'
                }}
              />
              <select
                className="form-input"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                required
                style={{ paddingLeft: '40px', appearance: 'none', WebkitAppearance: 'none' }}
              >
                <option value="developer">Developer (Deploy / Logs Read & Write Access)</option>
                <option value="admin">System Administrator (Full CRUD + Delete Access)</option>
              </select>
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
              <span>Saving credentials...</span>
            ) : (
              <>
                <PlusCircle size={18} />
                <span>Initialize Profile</span>
              </>
            )}
          </button>

          {/* Toggle login */}
          <div style={{ textAlign: 'center', fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', marginTop: '12px' }}>
            Already enrolled in the pipeline?{' '}
            <button
              type="button"
              onClick={onToggleLogin}
              style={{
                background: 'none',
                border: 'none',
                color: 'hsl(var(--primary))',
                fontWeight: 600,
                cursor: 'pointer',
                textDecoration: 'underline'
              }}
            >
              Sign In here
            </button>
          </div>
        </form>
      </GlassCard>
    </div>
  );
};

export default Register;
