import React from 'react';
import { Terminal, Shield, Cpu } from 'lucide-react';

const Navbar = ({ user, activePage, serverHealth }) => {
  return (
    <nav
      className="glass-panel"
      style={{
        padding: '16px 24px',
        borderRadius: '0 0 12px 12px',
        borderTop: 'none',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '24px',
        backgroundColor: 'rgba(19, 27, 46, 0.85)'
      }}
    >
      {/* Brand Logo & Name */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div
          style={{
            background: 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--secondary)) 100%)',
            padding: '8px',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Terminal size={22} color="white" />
        </div>
        <div>
          <span style={{ fontSize: '1.1rem', fontWeight: 800, color: 'white', letterSpacing: '-0.02em' }}>
            LPU DEVOPS
          </span>
          <span style={{ fontSize: '0.7rem', display: 'block', color: 'hsl(var(--text-secondary))', letterSpacing: '0.05em' }}>
            B.TECH 3RD YEAR PROJECT
          </span>
        </div>
      </div>

      {/* Active Area Title */}
      <div style={{ fontSize: '1rem', fontWeight: 600, color: 'white', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ color: 'hsl(var(--text-muted))' }}>/</span>
        <span>{activePage.toUpperCase()}</span>
      </div>

      {/* Right Side Status & User badge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        {/* Real-time Health Monitor */}
        <div
          className="glass-panel"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 12px',
            borderRadius: '20px',
            fontSize: '0.8rem',
            fontWeight: 600,
            backgroundColor: 'rgba(11, 15, 25, 0.4)'
          }}
        >
          <span className={`pulse-dot ${serverHealth?.status === 'UP' ? 'success' : 'failed'}`} />
          <span style={{ color: 'hsl(var(--text-secondary))' }}>
            API: {serverHealth?.status === 'UP' ? 'ONLINE' : 'OFFLINE'}
          </span>
        </div>

        {/* User Card info */}
        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', color: 'white' }}>
                {user.name}
              </span>
              <span style={{ fontSize: '0.7rem', display: 'inline-flex', alignItems: 'center', gap: '3px', color: 'hsl(var(--success))', fontWeight: 700, textTransform: 'uppercase' }}>
                <Shield size={10} />
                {user.role}
              </span>
            </div>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.9rem',
                boxShadow: '0 0 10px rgba(59, 130, 246, 0.3)'
              }}
            >
              {user.name.split(' ').map(n => n[0]).join('')}
            </div>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.85rem',
              color: 'hsl(var(--text-secondary))'
            }}
          >
            <Shield size={14} />
            <span>Developer Account</span>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
