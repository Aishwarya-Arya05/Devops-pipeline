import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Trash2, Filter, HardDrive, RefreshCw, Download } from 'lucide-react';
import GlassCard from '../components/GlassCard';

const SystemLogs = () => {
  const [logs, setLogs] = useState([]);
  const [filter, setFilter] = useState('all');
  const [isStreaming, setIsStreaming] = useState(true);
  const terminalEndRef = useRef(null);

  const initialLogs = [
    { time: '21:30:00', service: 'db', level: 'info', message: 'PostgreSQL Database Engine boot initialized' },
    { time: '21:30:01', service: 'db', level: 'info', message: 'database system is ready to accept connections on port 5432' },
    { time: '21:30:04', service: 'backend', level: 'info', message: 'Connecting to database at host db:5432...' },
    { time: '21:30:05', service: 'backend', level: 'info', message: 'PostgreSQL connection established successfully.' },
    { time: '21:30:05', service: 'backend', level: 'info', message: 'Database tables initialized. Schema check completed.' },
    { time: '21:30:06', service: 'backend', level: 'info', message: 'Express Server listening on port 5000' },
    { time: '21:30:08', service: 'nginx', level: 'info', message: 'nginx/1.25.4 starting up...' },
    { time: '21:30:08', service: 'nginx', level: 'info', message: 'Configuration parsing successful. Binding listeners...' },
    { time: '21:30:10', service: 'nginx', level: 'info', message: 'Proxying public paths to react container and /api to node container' },
    { time: '21:31:00', service: 'github', level: 'info', message: 'Webhook event received: push on branch main' },
    { time: '21:31:01', service: 'github', level: 'info', message: 'Continuous Integration workflow #24 triggered on runner-ubuntu-2204' }
  ];

  // Set initial logs once
  useEffect(() => {
    setLogs(initialLogs);
  }, []);

  // Live streaming simulator
  useEffect(() => {
    if (!isStreaming) return;

    const messages = {
      nginx: [
        '172.22.0.1 - - [18/May/2026:21:35:12] "GET /api/deployments/stats HTTP/1.1" 200 452 "http://localhost/" "Mozilla/5.0"',
        '172.22.0.1 - - [18/May/2026:21:35:15] "GET /health HTTP/1.1" 200 124 "-" "Docker-HealthCheck-Probe"',
        '172.22.0.1 - - [18/May/2026:21:35:30] "POST /api/auth/login HTTP/1.1" 200 188 "http://localhost/login" "Mozilla/5.0"',
        '172.22.0.1 - - [18/May/2026:21:36:01] "GET /assets/index-D4E5F6A.js HTTP/1.1" 304 0 "http://localhost/" "Mozilla/5.0"'
      ],
      backend: [
        '[HTTP] GET /api/deployments/stats - 200 (12ms)',
        '[API] Verifying credentials for user: admin@devops.lpu.in',
        '[API] Auth token issued. Expiration set to 24h.',
        '[HTTP] POST /api/auth/login - 200 (148ms)',
        '[API] System health telemetry metrics fetched.'
      ],
      db: [
        'LOG: statement: SELECT COUNT(*) FROM deployments',
        'LOG: statement: SELECT NOW()',
        'LOG: statement: INSERT INTO system_logs (service, level, message) VALUES (\'backend\', \'info\', ...)',
        'LOG: checkpoint starting: time limit reached'
      ],
      github: [
        '[CI/CD] ESLint step completed: 0 errors detected.',
        '[CI/CD] Jest unit testing suite successfully validated in 2.84s',
        '[CI/CD] Playwright E2E browser environments resolved in 14.1s',
        '[CI/CD] Remote rollout complete. Webhooks dispatched.'
      ]
    };

    const interval = setInterval(() => {
      const services = ['nginx', 'backend', 'db', 'github'];
      const randomService = services[Math.floor(Math.random() * services.length)];
      const list = messages[randomService];
      const randomMessage = list[Math.floor(Math.random() * list.length)];
      
      const now = new Date();
      const timeStr = now.toTimeString().split(' ')[0];

      setLogs(prev => [
        ...prev,
        {
          time: timeStr,
          service: randomService,
          level: randomMessage.toLowerCase().includes('error') ? 'error' : 'info',
          message: randomMessage
        }
      ].slice(-100)); // Cap logs history size to prevent browser lag
    }, 3000);

    return () => clearInterval(interval);
  }, [isStreaming]);

  // Scroll to bottom whenever new logs arrive
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  const clearLogs = () => {
    setLogs([]);
  };

  const exportLogs = () => {
    const textContent = logs.map(log => `[${log.time}] [${log.service.toUpperCase()}] [${log.level.toUpperCase()}] ${log.message}`).join('\n');
    const blob = new Blob([textContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `system_logs_${new Date().getTime()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredLogs = logs.filter(log => filter === 'all' || log.service === filter);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Top Header Card */}
      <div 
        className="glass-panel"
        style={{
          padding: '24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: 'rgba(19, 27, 46, 0.75)'
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'white', letterSpacing: '-0.02em' }}>
            Multi-Service Streaming Log Aggregator
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', marginTop: '4px' }}>
            Real-time logs showing container interactions, reverse proxy headers, and automated webhooks.
          </p>
        </div>

        {/* Toolbar Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          
          {/* Stream toggles */}
          <button 
            onClick={() => setIsStreaming(!isStreaming)} 
            className="btn-secondary"
            style={{ 
              padding: '8px 14px', 
              borderColor: isStreaming ? 'hsl(var(--success))' : 'hsl(var(--border))',
              backgroundColor: isStreaming ? 'rgba(16, 185, 129, 0.05)' : 'transparent',
              color: isStreaming ? 'hsl(var(--success))' : 'white'
            }}
          >
            {isStreaming ? <Pause size={16} /> : <Play size={16} />}
            <span>{isStreaming ? 'Streaming' : 'Paused'}</span>
          </button>

          {/* Purge screen */}
          <button onClick={clearLogs} className="btn-secondary" style={{ padding: '8px 14px', color: 'hsl(var(--danger))' }}>
            <Trash2 size={16} />
            <span>Purge Screen</span>
          </button>

          {/* Export Logs */}
          <button onClick={exportLogs} className="btn-secondary" style={{ padding: '8px 14px', color: 'hsl(var(--info))' }}>
            <Download size={16} />
            <span>Export</span>
          </button>

        </div>
      </div>

      {/* Main Terminal View */}
      <GlassCard 
        hoverEffect={false}
        headerAction={
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Filter size={14} color="hsl(var(--text-muted))" />
            <select 
              className="form-input" 
              value={filter} 
              onChange={(e) => setFilter(e.target.value)}
              style={{ padding: '6px 12px', fontSize: '0.8rem', width: '160px', height: '32px' }}
            >
              <option value="all">All Services</option>
              <option value="nginx">Reverse Proxy (Nginx)</option>
              <option value="backend">Express REST API</option>
              <option value="db">Postgres Database</option>
              <option value="github">GitHub actions runner</option>
            </select>
          </div>
        }
      >
        <div 
          className="terminal-view" 
          style={{ 
            height: '60vh', 
            maxHeight: 'none', 
            overflowY: 'auto',
            border: '1px solid hsl(var(--border))',
            backgroundColor: '#03050a'
          }}
        >
          {filteredLogs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'hsl(var(--text-muted))' }}>
              Terminal clear. Awaiting fresh stream events...
            </div>
          ) : (
            filteredLogs.map((log, idx) => {
              let serviceColor = '#3b82f6';
              if (log.service === 'nginx') serviceColor = '#c084fc';
              else if (log.service === 'db') serviceColor = '#10b981';
              else if (log.service === 'github') serviceColor = '#fbbf24';

              return (
                <div key={idx} style={{ marginBottom: '6px', fontSize: '0.85rem' }}>
                  <span className="log-time" style={{ color: '#475569', marginRight: '8px' }}>
                    [{log.time}]
                  </span>
                  <span 
                    style={{ 
                      color: serviceColor, 
                      fontWeight: 700, 
                      marginRight: '8px', 
                      fontFamily: 'JetBrains Mono, monospace',
                      display: 'inline-block',
                      width: '80px'
                    }}
                  >
                    {log.service.toUpperCase()}
                  </span>
                  <span 
                    className={log.level === 'error' ? 'log-error' : ''}
                    style={{ color: log.level === 'error' ? '#f87171' : '#cbd5e1' }}
                  >
                    {log.message}
                  </span>
                </div>
              );
            })
          )}
          <div ref={terminalEndRef} />
        </div>
      </GlassCard>

    </div>
  );
};

export default SystemLogs;
