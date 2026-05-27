import React from 'react';

/**
 * Reusable Glassmorphism Card panel
 */
const GlassCard = ({ children, className = '', title, subtitle, headerAction, hoverEffect = true }) => {
  return (
    <div className={`glass-panel p-6 ${hoverEffect ? 'glass-panel-hover' : ''} ${className}`} style={{ padding: '24px' }}>
      {(title || subtitle || headerAction) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', gap: '16px' }}>
          <div>
            {title && <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'white', letterSpacing: '-0.02em' }}>{title}</h3>}
            {subtitle && <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', marginTop: '2px' }}>{subtitle}</p>}
          </div>
          {headerAction && <div>{headerAction}</div>}
        </div>
      )}
      <div>
        {children}
      </div>
    </div>
  );
};

export default GlassCard;
