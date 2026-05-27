'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Activity, Cpu, MemoryStick, Zap, ShieldCheck, RotateCcw, ArrowRightLeft, Star, Rocket, ChevronDown, Server, Users, AlertTriangle, CheckCircle2, XCircle, Loader2, RefreshCw } from 'lucide-react';
import io from 'socket.io-client';

// ── Helpers ──────────────────────────────────────────────────────────────────
const TRAFFIC_PRESETS = [0, 10, 25, 50, 75, 100];

const statusColor = (s) => {
  if (s === 'live')      return '#10b981';
  if (s === 'ready')     return '#38bdf8';
  if (s === 'deploying') return '#eab308';
  if (s === 'failed')    return '#f43f5e';
  return '#64748b';
};
const healthColor = (h) => {
  if (h === 'healthy')  return '#10b981';
  if (h === 'checking') return '#eab308';
  if (h === 'unhealthy')return '#f43f5e';
  return '#64748b';
};
const cpuColor = (v) => v > 75 ? '#f43f5e' : v > 50 ? '#eab308' : '#10b981';

// ── Traffic Flow Dots ─────────────────────────────────────────────────────────
const FlowDots = ({ color, count = 5 }) => (
  <div className="traffic-flow" style={{ justifyContent: 'center' }}>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="traffic-dot" style={{ background: color, animationDelay: `${i * 0.25}s` }} />
    ))}
  </div>
);

// ── Environment Card ──────────────────────────────────────────────────────────
const EnvCard = ({ env, accentColor }) => {
  const isLive     = env.status === 'live';
  const isIdle     = env.status === 'idle';
  const isDeploying= env.status === 'deploying';

  return (
    <div
      className={`glass-panel bg-env-card ${isLive ? 'live' : ''}`}
      style={{
        border: `1px solid ${isLive ? accentColor + '44' : 'rgba(255,255,255,0.05)'}`,
        boxShadow: isLive ? `0 0 30px -8px ${accentColor}33` : 'none',
        flex: 1,
        minWidth: '260px',
        padding: '20px',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: accentColor, boxShadow: `0 0 8px ${accentColor}` }} />
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'white' }}>{env.name}</h4>
            <span style={{ fontSize: '0.72rem', color: 'hsl(var(--text-muted))' }}>{env.id.toUpperCase()}</span>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
          <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: '8px', background: statusColor(env.status) + '1a', color: statusColor(env.status), textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {isDeploying ? <><Loader2 size={10} className="animate-spin" style={{ display:'inline',marginRight:'3px' }}/></> : null}
            {env.status}
          </span>
          <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: '8px', background: healthColor(env.health) + '1a', color: healthColor(env.health) }}>
            ♡ {env.health}
          </span>
        </div>
      </div>

      {/* Version & image */}
      <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '8px', padding: '10px 12px', marginBottom: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <span style={{ fontSize: '0.72rem', color: 'hsl(var(--text-muted))' }}>VERSION</span>
          <span style={{ fontSize: '0.88rem', fontWeight: 800, color: 'white' }}>{env.version}</span>
        </div>
        <div style={{ fontSize: '0.72rem', color: 'hsl(var(--info))', fontFamily: 'JetBrains Mono,monospace', wordBreak: 'break-all' }}>{env.imageTag}</div>
      </div>

      {/* Traffic */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '0.78rem', color: 'hsl(var(--text-secondary))' }}>
          <span>Traffic</span>
          <strong style={{ color: accentColor, fontSize: '1rem' }}>{env.trafficPercent}%</strong>
        </div>
        <div className="traffic-bar-track">
          <div className="traffic-bar-fill" style={{ width: `${env.trafficPercent}%`, background: `linear-gradient(90deg, ${accentColor}aa, ${accentColor})` }} />
        </div>
        {env.trafficPercent > 0 && <div style={{ marginTop: '8px' }}><FlowDots color={accentColor} count={Math.max(2, Math.round(env.trafficPercent / 20))} /></div>}
      </div>

      {/* Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
          <Cpu size={14} color={cpuColor(env.cpuUsage)} style={{ margin: '0 auto 4px' }} />
          <div style={{ fontSize: '1rem', fontWeight: 800, color: cpuColor(env.cpuUsage) }}>{env.cpuUsage}%</div>
          <div style={{ fontSize: '0.68rem', color: 'hsl(var(--text-muted))' }}>CPU</div>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
          <Activity size={14} color="#a78bfa" style={{ margin: '0 auto 4px' }} />
          <div style={{ fontSize: '1rem', fontWeight: 800, color: '#a78bfa' }}>{env.memoryUsage}MB</div>
          <div style={{ fontSize: '0.68rem', color: 'hsl(var(--text-muted))' }}>Memory</div>
        </div>
      </div>
    </div>
  );
};

// ── Traffic Diagram ───────────────────────────────────────────────────────────
const TrafficDiagram = ({ bluePercent, greenPercent }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', padding: '20px 10px', minWidth: '160px' }}>
    {/* Users */}
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 14px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
      <Users size={14} color="hsl(var(--text-secondary))" />
      <span style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', fontWeight: 700 }}>Users</span>
    </div>

    {/* Down arrow */}
    <div style={{ width: '2px', height: '20px', background: 'linear-gradient(180deg,rgba(255,255,255,0.15),rgba(255,255,255,0.05))' }} />

    {/* Load Balancer */}
    <div className="lb-box">
      <Server size={14} style={{ margin: '0 auto 4px' }} />
      Load Balancer
    </div>

    {/* Fork arrows */}
    <div style={{ display: 'flex', alignItems: 'flex-start', width: '100%', justifyContent: 'space-between', padding: '0 8px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
        <div style={{ width: '2px', height: '20px', background: bluePercent > 0 ? '#3b82f6' : 'rgba(255,255,255,0.06)', transition: 'background 0.5s' }} />
        <span style={{ fontSize: '0.72rem', fontWeight: 800, color: bluePercent > 0 ? '#3b82f6' : 'hsl(var(--text-muted))' }}>{bluePercent}%</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
        <div style={{ width: '2px', height: '20px', background: greenPercent > 0 ? '#10b981' : 'rgba(255,255,255,0.06)', transition: 'background 0.5s' }} />
        <span style={{ fontSize: '0.72rem', fontWeight: 800, color: greenPercent > 0 ? '#10b981' : 'hsl(var(--text-muted))' }}>{greenPercent}%</span>
      </div>
    </div>
  </div>
);

// ── Event Log ─────────────────────────────────────────────────────────────────
const EventLog = ({ events }) => {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [events]);
  const color = (t) => t === 'success' ? '#4ade80' : t === 'warning' ? '#fbbf24' : t === 'error' ? '#f87171' : '#94a3b8';

  return (
    <div ref={ref} style={{ maxHeight: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0 }}>
      {events.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '20px', color: 'hsl(var(--text-muted))', fontSize: '0.82rem' }}>No events yet. Start a deployment to begin.</div>
      ) : events.map((e, i) => (
        <div key={i} className="bg-event-line" style={{ color: color(e.type) }}>{e.message}</div>
      ))}
    </div>
  );
};

// ── Main Component ────────────────────────────────────────────────────────────
const BlueGreenSimulator = ({ token }) => {
  const [envs, setEnvs]     = useState(null);
  const [events, setEvents] = useState([]);
  const [busy, setBusy]     = useState(false);
  const [greenVersion, setGreenVersion] = useState('v1.0.2');
  const [selectedTraffic, setSelectedTraffic] = useState(null);

  const addEvent = useCallback((e) => {
    setEvents(prev => [...prev.slice(-49), e]);
  }, []);

  // Socket.io
  useEffect(() => {
    const socket = io(window.location.origin, { transports: ['websocket', 'polling'] });
    socket.on('bg-state-update', (data) => {
      setEnvs(data);
      if (data.green) setSelectedTraffic(data.green.trafficPercent);
    });
    socket.on('bg-metrics-update', (data) => setEnvs(data));
    socket.on('bg-event', (e) => {
      addEvent(e);
      if (e.type === 'success' || e.type === 'error') setBusy(false);
    });
    return () => socket.disconnect();
  }, [addEvent]);

  // Fetch initial state
  useEffect(() => {
    fetch('/api/environments').then(r => r.json()).then(d => {
      if (d.success) {
        setEnvs(d.data);
        setSelectedTraffic(d.data.green?.trafficPercent ?? 0);
      }
    }).catch(console.error);
  }, []);

  const call = async (url, body = {}) => {
    setBusy(true);
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const d = await r.json();
      if (!d.success) { addEvent({ type: 'error', message: `Error: ${d.message}` }); setBusy(false); }
    } catch (e) {
      addEvent({ type: 'error', message: `Network error: ${e.message}` });
      setBusy(false);
    }
  };

  const handleTrafficShift = (pct) => {
    setSelectedTraffic(pct);
    call('/api/environments/traffic', { greenPercent: pct });
  };

  if (!envs) {
    return (
      <div className="glass-panel" style={{ padding: '48px', textAlign: 'center' }}>
        <Loader2 size={24} className="animate-spin" style={{ margin: '0 auto 12px', color: 'hsl(var(--primary))' }} />
        <p style={{ color: 'hsl(var(--text-secondary))' }}>Connecting to Blue-Green controller…</p>
      </div>
    );
  }

  const blue  = envs.blue;
  const green = envs.green;
  const canPromote  = green?.health === 'healthy' && green?.status !== 'idle';
  const canDeploy   = !busy;
  const needsHealth = green?.health !== 'healthy' && green?.status === 'ready';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

      {/* ── Header ── */}
      <div className="glass-panel" style={{ padding: '18px 24px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'center', background: 'rgba(19,27,46,0.75)' }}>
        <div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'white', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ArrowRightLeft size={18} color="#a78bfa" />Blue-Green Deployment Simulator
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', marginTop: '3px' }}>
            Zero-downtime production strategy — swap environments without dropping requests.
          </p>
        </div>
        {busy && (
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#eab308', padding: '5px 12px', borderRadius: '8px', background: 'rgba(234,179,8,0.08)', border: '1px solid rgba(234,179,8,0.2)' }}>
            <Loader2 size={13} className="animate-spin" />Operation in progress…
          </span>
        )}
      </div>

      {/* ── Deploy to Green ── */}
      <div className="glass-panel" style={{ padding: '18px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <Rocket size={16} color="#10b981" />
          <span style={{ fontWeight: 700, color: 'white', fontSize: '0.92rem' }}>Deploy to Green</span>
          <input
            value={greenVersion}
            onChange={e => setGreenVersion(e.target.value)}
            className="form-input"
            style={{ width: '130px', padding: '6px 10px', fontSize: '0.85rem' }}
            placeholder="v1.0.2"
          />
          <button
            disabled={!canDeploy}
            onClick={() => call('/api/environments/green/start', { version: greenVersion })}
            className="btn-primary"
            style={{ padding: '7px 16px', fontSize: '0.85rem' }}
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Rocket size={14} />}
            Deploy to Green
          </button>
          <button
            disabled={busy}
            onClick={() => call('/api/environments/health')}
            className="btn-secondary"
            style={{ padding: '7px 14px', fontSize: '0.85rem' }}
          >
            <ShieldCheck size={14} />Run Health Checks
          </button>
        </div>
      </div>

      {/* ── Topology + Cards ── */}
      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', alignItems: 'stretch' }}>
        <EnvCard env={blue}  accentColor="#3b82f6" />
        <TrafficDiagram bluePercent={blue.trafficPercent} greenPercent={green.trafficPercent} />
        <EnvCard env={green} accentColor="#10b981" />
      </div>

      {/* ── Traffic Controls ── */}
      <div className="glass-panel" style={{ padding: '18px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px', flexWrap: 'wrap' }}>
          <Zap size={16} color="#eab308" />
          <span style={{ fontWeight: 700, color: 'white', fontSize: '0.92rem' }}>Traffic Routing Controls</span>
          <span style={{ fontSize: '0.78rem', color: 'hsl(var(--text-muted))' }}>— Green receives:</span>
        </div>

        {/* Preset traffic buttons */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          {TRAFFIC_PRESETS.map(pct => (
            <button
              key={pct}
              className={`traffic-btn ${selectedTraffic === pct ? 'active' : ''}`}
              disabled={busy}
              onClick={() => handleTrafficShift(pct)}
              style={{ minWidth: '52px' }}
            >
              {pct}%
            </button>
          ))}
        </div>

        {/* Action row */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            disabled={!canPromote || busy}
            onClick={() => call('/api/environments/promote')}
            className="btn-primary"
            style={{ padding: '8px 16px', fontSize: '0.85rem', background: canPromote ? undefined : 'rgba(255,255,255,0.04)' }}
            title={canPromote ? 'Promote Green to Live' : 'Run health checks on Green first'}
          >
            <Star size={14} />Promote Green → Live
          </button>
          <button
            disabled={busy}
            onClick={() => call('/api/environments/revert')}
            className="btn-secondary"
            style={{ padding: '8px 14px', fontSize: '0.85rem' }}
          >
            <RotateCcw size={14} />Rollback to Blue
          </button>
        </div>

        {needsHealth && (
          <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#fbbf24', padding: '8px 12px', borderRadius: '8px', background: 'rgba(234,179,8,0.06)', border: '1px solid rgba(234,179,8,0.15)' }}>
            <AlertTriangle size={14} />Run Health Checks before promoting Green to live traffic.
          </div>
        )}
      </div>

      {/* ── Event Log ── */}
      <div className="glass-panel" style={{ padding: '18px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Activity size={15} color="hsl(var(--info))" />
          <span style={{ fontWeight: 700, color: 'white', fontSize: '0.92rem' }}>Live Event Stream</span>
          <span className="pulse-dot success" style={{ width: '7px', height: '7px', marginLeft: '4px' }} />
          <button onClick={() => setEvents([])} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--text-muted))', fontSize: '0.75rem' }}>Clear</button>
        </div>
        <div className="terminal-view" style={{ maxHeight: '200px' }}>
          <EventLog events={events} />
        </div>
      </div>
    </div>
  );
};

export default BlueGreenSimulator;
