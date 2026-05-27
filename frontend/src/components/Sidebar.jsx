import React from 'react';
import { LayoutGrid, GitBranch, ScrollText, LogOut, Award, User, RefreshCw } from 'lucide-react';

const Sidebar = ({ activePage, setActivePage, user, onLogout }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Telemetry Dashboard', icon: LayoutGrid },
    { id: 'deployments', label: 'Deployments (CRUD)', icon: GitBranch },
    { id: 'logs', label: 'System Live Logs', icon: ScrollText },
    { id: 'profile', label: 'User Profile', icon: User },
  ];

  return (
    <div
      className="glass-panel"
      style={{
        width: '260px',
        padding: '24px 16px',
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 48px)',
        position: 'sticky',
        top: '24px',
        backgroundColor: 'rgba(19, 27, 46, 0.75)',
        zIndex: 50
      }}
    >
      {/* Title / Section */}
      <h2 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'hsl(var(--text-muted))', letterSpacing: '0.1em', textTransform: 'uppercase', paddingLeft: '12px', marginBottom: '16px' }}>
        Pipeline Control
      </h2>

      {/* Navigation Links */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: '0.9rem',
                fontWeight: isActive ? 600 : 500,
                color: isActive ? 'white' : 'hsl(var(--text-secondary))',
                backgroundColor: isActive ? 'rgba(59, 130, 246, 0.15)' : 'transparent',
                borderLeft: isActive ? '3px solid hsl(var(--primary))' : '3px solid transparent',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                if (!isActive) e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.03)';
              }}
              onMouseLeave={(e) => {
                if (!isActive) e.target.style.backgroundColor = 'transparent';
              }}
            >
              <Icon size={18} color={isActive ? 'hsl(var(--primary))' : 'currentColor'} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Student Project Academic Card */}
      <div
        className="glass-panel"
        style={{
          padding: '12px',
          borderRadius: '8px',
          fontSize: '0.75rem',
          backgroundColor: 'rgba(11, 15, 25, 0.5)',
          marginBottom: '16px',
          borderLeft: '3px solid hsl(var(--secondary))'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: 'white', marginBottom: '6px' }}>
          <Award size={14} color="hsl(var(--secondary))" />
          <span>B.Tech Project Report</span>
        </div>
        <div style={{ color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <div><strong style={{ color: 'white' }}>By:</strong> Aishwarya Arya</div>
          <div><strong style={{ color: 'white' }}>Reg No:</strong> 12310950</div>
          <div><strong style={{ color: 'white' }}>Guide:</strong> Raj Mohan Singh</div>
          <div style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))', marginTop: '4px', borderTop: '1px solid hsl(var(--border))', paddingTop: '4px' }}>
            Lovely Professional University
          </div>
        </div>
      </div>

      {/* Logout button / Footer */}
      {user && (
        <button
          onClick={onLogout}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '12px',
            borderRadius: '8px',
            border: '1px solid hsl(var(--border))',
            cursor: 'pointer',
            textAlign: 'left',
            fontSize: '0.9rem',
            fontWeight: 600,
            color: 'hsl(var(--danger))',
            backgroundColor: 'rgba(244, 63, 94, 0.03)',
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = 'rgba(244, 63, 94, 0.1)';
            e.target.style.borderColor = 'hsl(var(--danger))';
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = 'rgba(244, 63, 94, 0.03)';
            e.target.style.borderColor = 'hsl(var(--border))';
          }}
        >
          <LogOut size={18} />
          <span>Logout Session</span>
        </button>
      )}
    </div>
  );
};

export default Sidebar;
