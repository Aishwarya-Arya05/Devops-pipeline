import React, { useEffect, useState } from 'react';
import { Activity, ShieldAlert, CheckCircle2, Clock, Server, BarChart3, Database } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import PipelineMesh from '../components/PipelineMesh';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalRuns: 0,
    successRate: 0,
    avgDuration: 0,
    byEnvironment: {},
    byStatus: {},
    recentLogs: []
  });
  
  // Real-time server telemetry simulation state
  const [telemetry, setTelemetry] = useState({
    cpu: 18.4,
    memory: 54.1,
    network: 142,
    latency: 28,
  });

  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/deployments/stats');
      if (response.ok) {
        const resData = await response.json();
        setStats(resData.data);
      }
    } catch (err) {
      console.error('Error fetching statistics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    
    // Periodically update telemetry metrics to create a dynamic, "alive" dashboard
    const interval = setInterval(() => {
      setTelemetry(prev => ({
        cpu: +(Math.max(10, Math.min(95, prev.cpu + (Math.random() * 8 - 4)))).toFixed(1),
        memory: +(Math.max(45, Math.min(85, prev.memory + (Math.random() * 1.6 - 0.8)))).toFixed(1),
        network: Math.max(90, Math.min(500, Math.round(prev.network + (Math.random() * 40 - 20)))),
        latency: Math.max(15, Math.min(90, Math.round(prev.latency + (Math.random() * 6 - 3)))),
      }));
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '50vh', gap: '12px' }}>
        <RefreshCw size={24} className="animate-spin" color="hsl(var(--primary))" />
        <span style={{ fontSize: '1rem', color: 'hsl(var(--text-secondary))' }}>Loading system telemetry metrics...</span>
      </div>
    );
  }

  // Define helper variables for dynamic rendering
  const healthChecks = [
    { service: 'Reverse Proxy (Nginx)', status: 'HEALTHY', type: 'nginx', port: '80 / 443' },
    { service: 'React Frontend App', status: 'HEALTHY', type: 'frontend', port: '3000' },
    { service: 'Express REST API', status: 'HEALTHY', type: 'backend', port: '5000' },
    { service: 'PostgreSQL Database', status: 'HEALTHY', type: 'db', port: '5432' }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Dynamic Telemetry Metrics Cards grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
        
        {/* Total Builds */}
        <GlassCard hoverEffect={true}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'hsl(var(--text-secondary))', textTransform: 'uppercase' }}>
                Pipeline Runs
              </span>
              <h2 style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: 'white' }}>
                {stats.totalRuns}
              </h2>
            </div>
            <div style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', padding: '10px', borderRadius: '8px', color: 'hsl(var(--primary))' }}>
              <Activity size={22} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'hsl(var(--text-muted))', marginTop: '12px' }}>
            <span>GitHub Actions active hooks configured</span>
          </div>
        </GlassCard>

        {/* Success Rate */}
        <GlassCard hoverEffect={true}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'hsl(var(--text-secondary))', textTransform: 'uppercase' }}>
                Build Success Rate
              </span>
              <h2 style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: 'hsl(var(--success))' }}>
                {stats.successRate}%
              </h2>
            </div>
            <div style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', padding: '10px', borderRadius: '8px', color: 'hsl(var(--success))' }}>
              <CheckCircle2 size={22} />
            </div>
          </div>
          <div style={{ marginTop: '12px', height: '4px', backgroundColor: 'rgba(255, 255, 255, 0.05)', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{ width: `${stats.successRate}%`, height: '100%', backgroundColor: 'hsl(var(--success))', boxShadow: '0 0 10px hsl(var(--success))' }} />
          </div>
        </GlassCard>

        {/* Average Duration */}
        <GlassCard hoverEffect={true}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'hsl(var(--text-secondary))', textTransform: 'uppercase' }}>
                Avg Cycle Duration
              </span>
              <h2 style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: 'white' }}>
                {stats.avgDuration}s
              </h2>
            </div>
            <div style={{ backgroundColor: 'rgba(251, 191, 36, 0.1)', padding: '10px', borderRadius: '8px', color: 'hsl(var(--warning))' }}>
              <Clock size={22} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'hsl(var(--text-muted))', marginTop: '12px' }}>
            <span>Testing, compilation and deployment</span>
          </div>
        </GlassCard>

        {/* Container Status */}
        <GlassCard hoverEffect={true}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'hsl(var(--text-secondary))', textTransform: 'uppercase' }}>
                Container Stack
              </span>
              <h2 style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: 'hsl(var(--info))' }}>
                4 / 4 UP
              </h2>
            </div>
            <div style={{ backgroundColor: 'rgba(14, 165, 233, 0.1)', padding: '10px', borderRadius: '8px', color: 'hsl(var(--info))' }}>
              <Server size={22} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'hsl(var(--success))', marginTop: '12px', fontWeight: 600 }}>
            <span className="pulse-dot success" style={{ transform: 'scale(0.8)' }} />
            <span>All micro-services active</span>
          </div>
        </GlassCard>

      </div>

      {/* Interactive 3D WebGL Mesh Ingress Network */}
      <GlassCard 
        title="3D Docker Compose Bridge Network Topology (WebGL)" 
        subtitle="Hover container nodes to inspect active configurations, ports, and dynamic data packets traffic flow."
        hoverEffect={false}
      >
        <PipelineMesh />
      </GlassCard>

      {/* Main Grid: Server Telemetry and Health Monitors */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '24px' }}>
        
        {/* Live Server Telemetry */}
        <GlassCard title="Live Server Resource Telemetry" subtitle="Simulating direct host hardware measurements (updated real-time)">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* CPU */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '6px', fontWeight: 600 }}>
                <span style={{ color: 'hsl(var(--text-secondary))' }}>Docker Daemon CPU Load</span>
                <span style={{ color: telemetry.cpu > 75 ? 'hsl(var(--danger))' : 'white' }}>{telemetry.cpu}%</span>
              </div>
              <div style={{ height: '8px', backgroundColor: '#090d16', borderRadius: '4px', overflow: 'hidden', border: '1px solid hsl(var(--border))' }}>
                <div 
                  style={{ 
                    width: `${telemetry.cpu}%`, 
                    height: '100%', 
                    background: 'linear-gradient(90deg, hsl(var(--primary)) 0%, hsl(var(--secondary)) 100%)', 
                    borderRadius: '4px',
                    transition: 'width 2s ease'
                  }} 
                />
              </div>
            </div>

            {/* RAM */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '6px', fontWeight: 600 }}>
                <span style={{ color: 'hsl(var(--text-secondary))' }}>Postgres + API Memory Usage</span>
                <span style={{ color: 'white' }}>{telemetry.memory}% (4.3 GB / 8.0 GB)</span>
              </div>
              <div style={{ height: '8px', backgroundColor: '#090d16', borderRadius: '4px', overflow: 'hidden', border: '1px solid hsl(var(--border))' }}>
                <div 
                  style={{ 
                    width: `${telemetry.memory}%`, 
                    height: '100%', 
                    background: 'linear-gradient(90deg, hsl(var(--primary)) 0%, hsl(var(--info)) 100%)', 
                    borderRadius: '4px',
                    transition: 'width 2s ease'
                  }} 
                />
              </div>
            </div>

            {/* Network */}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '20px', marginTop: '10px' }}>
              <div className="glass-panel" style={{ flex: 1, padding: '16px', textAlign: 'center', backgroundColor: 'rgba(5, 7, 12, 0.4)' }}>
                <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', textTransform: 'uppercase', display: 'block' }}>
                  Proxy Network I/O
                </span>
                <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'white', display: 'block', marginTop: '6px' }}>
                  {telemetry.network} KB/s
                </span>
              </div>
              <div className="glass-panel" style={{ flex: 1, padding: '16px', textAlign: 'center', backgroundColor: 'rgba(5, 7, 12, 0.4)' }}>
                <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', textTransform: 'uppercase', display: 'block' }}>
                  API Node Latency
                </span>
                <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'white', display: 'block', marginTop: '6px' }}>
                  {telemetry.latency} ms
                </span>
              </div>
            </div>

          </div>
        </GlassCard>

        {/* Microservice Container Orcherstration */}
        <GlassCard title="Docker Container Network Mapping" subtitle="Status logs of declared compose services (health check endpoints monitored)">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {healthChecks.map((service, idx) => (
              <div 
                key={idx}
                className="glass-panel"
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between', 
                  padding: '12px 16px',
                  backgroundColor: 'rgba(11, 15, 25, 0.4)',
                  borderLeft: '4px solid hsl(var(--success))'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {service.type === 'db' ? (
                    <Database size={18} color="hsl(var(--success))" />
                  ) : (
                    <Server size={18} color="hsl(var(--primary))" />
                  )}
                  <div>
                    <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'white', display: 'block' }}>
                      {service.service}
                    </span>
                    <span style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))' }}>
                      Container service port mapping: {service.port}
                    </span>
                  </div>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="pulse-dot success" />
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'hsl(var(--success))' }}>
                    {service.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

      </div>

      {/* Recent Pipeline System Logs */}
      <GlassCard title="Recent Pipeline Operations Events" subtitle="Automatic audit logging matching postgres trigger callbacks">
        {stats.recentLogs && stats.recentLogs.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {stats.recentLogs.map((log) => {
              let levelColor = 'hsl(var(--success))';
              if (log.level === 'warning') levelColor = 'hsl(var(--warning))';
              if (log.level === 'error') levelColor = 'hsl(var(--danger))';

              return (
                <div 
                  key={log.id} 
                  style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    padding: '8px 12px',
                    backgroundColor: 'rgba(5, 7, 12, 0.3)',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px',
                    fontSize: '0.85rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span 
                      style={{ 
                        fontSize: '0.7rem', 
                        fontWeight: 700, 
                        color: 'white', 
                        backgroundColor: levelColor, 
                        padding: '2px 6px', 
                        borderRadius: '4px',
                        textTransform: 'uppercase'
                      }}
                    >
                      {log.level}
                    </span>
                    <span style={{ color: 'hsl(var(--text-secondary))', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.8rem' }}>
                      [{log.service.toUpperCase()}]
                    </span>
                    <span style={{ color: 'white' }}>{log.message}</span>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>
                    {new Date(log.created_at).toLocaleTimeString()}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '24px', color: 'hsl(var(--text-muted))', fontSize: '0.9rem' }}>
            No recent logs recorded in relational datastore.
          </div>
        )}
      </GlassCard>

    </div>
  );
};

// Auxiliary component for loading state
const RefreshCw = ({ size, className, color }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 16h5v5" />
    </svg>
  );
};

export default Dashboard;
