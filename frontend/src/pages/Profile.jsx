import React from 'react';
import GlassCard from '../components/GlassCard';
import { User, Mail, Shield, Clock } from 'lucide-react';

const Profile = ({ user }) => {
  if (!user) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <header>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'white', marginBottom: '8px' }}>User Profile</h1>
        <p style={{ color: 'hsl(var(--text-secondary))' }}>Manage your account settings and preferences.</p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
        <GlassCard title="Profile Information" subtitle="Your personal account details.">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <User size={20} color="hsl(var(--primary))" />
              <div>
                <div style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))' }}>Full Name</div>
                <div style={{ fontWeight: 600, color: 'white' }}>{user.name}</div>
              </div>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Mail size={20} color="hsl(var(--primary))" />
              <div>
                <div style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))' }}>Email Address</div>
                <div style={{ fontWeight: 600, color: 'white' }}>{user.email}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Shield size={20} color="hsl(var(--primary))" />
              <div>
                <div style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))' }}>Role</div>
                <div style={{ fontWeight: 600, color: 'white', textTransform: 'capitalize' }}>{user.role}</div>
              </div>
            </div>

            {user.created_at && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Clock size={20} color="hsl(var(--primary))" />
                <div>
                  <div style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))' }}>Member Since</div>
                  <div style={{ fontWeight: 600, color: 'white' }}>{new Date(user.created_at).toLocaleDateString()}</div>
                </div>
              </div>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

export default Profile;
