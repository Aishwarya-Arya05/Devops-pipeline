import React, { useState, useEffect } from 'react';
import { Play, Eye, Edit, Trash2, GitPullRequest, Calendar, Clock, Terminal as TermIcon, Shield, Plus, RefreshCw, Hammer, Activity, CheckCircle2, XCircle, AlertOctagon } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import Modal from '../components/Modal';
import io from 'socket.io-client';
import RollbackDashboard from '../components/RollbackDashboard';
import BlueGreenSimulator from '../components/BlueGreenSimulator';

const Deployments = ({ user, token }) => {
  const [deployments, setDeployments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [triggerModalOpen, setTriggerModalOpen] = useState(false);
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedLogs, setSelectedLogs] = useState('');
  const [selectedVersion, setSelectedVersion] = useState('');
  
  // Real-time active pipeline states
  const [activeDeployment, setActiveDeployment] = useState(null);
  const [errorPopup, setErrorPopup] = useState(null);

  // Forms states
  const [env, setEnv] = useState('production');
  const [version, setVersion] = useState('v1.0.2');
  const [sha, setSha] = useState('a3f4e2c');
  const [message, setMessage] = useState('Feature: optimize relational constraints and queries');
  const [triggeredBy, setTriggeredBy] = useState(user?.name || 'Aishwarya Arya');
  
  const [editId, setEditId] = useState(null);
  const [editStatus, setEditStatus] = useState('success');
  const [editLogs, setEditLogs] = useState('');
  const [editDuration, setEditDuration] = useState(240);

  const fetchDeployments = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/deployments?limit=30');
      if (response.ok) {
        const resData = await response.json();
        setDeployments(resData.data);
      }
    } catch (err) {
      console.error('Error fetching deployments:', err);
    } finally {
      setLoading(false);
    }
  };

  // 🔌 Establish live WebSocket subscription
  useEffect(() => {
    const socket = io(window.location.origin, {
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      console.log('📡 Connected to DevOps Live WebSocket');
    });

    socket.on('deployment-start', (data) => {
      setActiveDeployment(data);
      setErrorPopup(null);
    });

    socket.on('build-running', (data) => {
      setActiveDeployment(data);
    });

    socket.on('test-running', (data) => {
      setActiveDeployment(data);
    });

    socket.on('deploy-running', (data) => {
      setActiveDeployment(data);
    });

    socket.on('deployment-success', (data) => {
      setActiveDeployment(data);
      fetchDeployments(); // Reload CRUD history
      
      // Dynamic success confetti trigger
      if (typeof window !== 'undefined' && window.confetti) {
        window.confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.6 }
        });
      }
    });

    socket.on('deployment-failed', (data) => {
      setActiveDeployment(data);
      fetchDeployments(); // Reload CRUD history
      setErrorPopup({
        id: data.id,
        version: data.version,
        error: data.error || 'Playwright E2E browser gate crashed.'
      });
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Pre-populate dashboard with latest completed deployment on boot
  useEffect(() => {
    if (deployments.length > 0 && !activeDeployment) {
      const latest = deployments[0];
      let stage = 'Success';
      let progress = 100;

      if (latest.status === 'failed') {
        stage = 'Failed';
        progress = 85;
      } else if (latest.status === 'in_progress') {
        stage = 'Deploying';
        progress = 85;
      }

      setActiveDeployment({
        id: latest.id,
        environment: latest.environment,
        version: latest.version,
        commit_sha: latest.commit_sha,
        commit_message: latest.commit_message,
        triggered_by: latest.triggered_by,
        stage,
        status: latest.status,
        progress,
        elapsed: latest.duration || 10,
        branch: 'main'
      });
    }
  }, [deployments]);

  useEffect(() => {
    fetchDeployments();
  }, []);

  const handleRetry = () => {
    setErrorPopup(null);
    if (activeDeployment) {
      setVersion(activeDeployment.version);
      setSha(activeDeployment.commit_sha);
      setEnv(activeDeployment.environment);
      setMessage(`Retry: Rollout execution for ${activeDeployment.version}`);
    }
    setTriggerModalOpen(true);
  };

  const handleTrigger = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/deployments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          environment: env,
          version,
          commit_sha: sha,
          commit_message: message,
          triggered_by: triggeredBy
        })
      });

      if (response.ok) {
        setTriggerModalOpen(false);
        fetchDeployments();
        // Shift version code with a random addition
        setVersion(`v1.0.${Math.floor(Math.random() * 50) + 10}`);
        setSha(Math.random().toString(36).substring(2, 9));
      }
    } catch (err) {
      console.error('Error triggering deployment:', err);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`/api/deployments/${editId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          status: editStatus,
          logs: editLogs,
          duration: editDuration
        })
      });

      if (response.ok) {
        setEditModalOpen(false);
        fetchDeployments();
      }
    } catch (err) {
      console.error('Error updating deployment:', err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to permanently delete this deployment history record? This requires admin authentication.')) return;
    try {
      const response = await fetch(`/api/deployments/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        fetchDeployments();
      } else {
        const errData = await response.json();
        alert(errData.message || 'Access Denied: You must possess administrator privileges.');
      }
    } catch (err) {
      console.error('Error deleting deployment record:', err);
    }
  };

  const openLogModal = (versionStr, logsStr) => {
    setSelectedVersion(versionStr);
    setSelectedLogs(logsStr);
    setLogModalOpen(true);
  };

  const openEditModal = (deploy) => {
    setEditId(deploy.id);
    setEditStatus(deploy.status);
    setEditLogs(deploy.logs);
    setEditDuration(deploy.duration);
    setEditModalOpen(true);
  };

  // Helper to map status to each of the 5 visual cards
  const getStageStatus = (stageName) => {
    if (!activeDeployment) return 'idle';
    const status = activeDeployment.status;

    if (status === 'failed') {
      const progress = activeDeployment.progress;
      if (stageName === 'build') return progress <= 15 ? 'failed' : 'passed';
      if (stageName === 'testing') return progress <= 35 ? (progress > 15 ? 'failed' : 'idle') : 'passed';
      if (stageName === 'deploying') return progress <= 60 ? (progress > 35 ? 'failed' : 'idle') : 'passed';
      if (stageName === 'success') return 'idle';
      if (stageName === 'failed') return 'active';
    }

    if (status === 'success') {
      if (stageName === 'failed') return 'idle';
      return 'passed';
    }

    if (stageName === 'build') {
      return status === 'build' || status === 'in_progress' ? 'active' : 'passed';
    }
    if (stageName === 'testing') {
      if (status === 'build' || status === 'in_progress') return 'idle';
      return status === 'testing' ? 'active' : 'passed';
    }
    if (stageName === 'deploying') {
      if (status === 'build' || status === 'testing' || status === 'in_progress') return 'idle';
      return status === 'deploying' ? 'active' : 'passed';
    }
    if (stageName === 'success') {
      return status === 'success' ? 'active' : 'idle';
    }
    if (stageName === 'failed') {
      return status === 'failed' ? 'active' : 'idle';
    }

    return 'idle';
  };

  const renderStageCard = (stageKey, title, IconComponent, badgeColor, progressVal) => {
    const stageStatus = getStageStatus(stageKey);
    
    let borderStyle = 'rgba(255, 255, 255, 0.03)';
    let backgroundStyle = 'rgba(19, 27, 46, 0.45)';
    let shadowStyle = 'none';
    let iconGlowColor = 'hsl(var(--text-muted))';
    let label = 'Idle';
    let labelBg = 'rgba(255, 255, 255, 0.02)';
    let labelColor = 'hsl(var(--text-secondary))';

    if (stageStatus === 'active') {
      borderStyle = badgeColor;
      backgroundStyle = 'rgba(255, 255, 255, 0.02)';
      shadowStyle = `0 8px 30px -8px ${badgeColor}33`;
      iconGlowColor = badgeColor;
      label = 'Underway';
      labelBg = `${badgeColor}22`;
      labelColor = badgeColor;
    } else if (stageStatus === 'passed') {
      borderStyle = 'rgba(16, 185, 129, 0.2)';
      backgroundStyle = 'rgba(16, 185, 129, 0.01)';
      iconGlowColor = 'hsl(var(--success))';
      label = 'Passed';
      labelBg = 'rgba(16, 185, 129, 0.1)';
      labelColor = 'hsl(var(--success))';
    } else if (stageStatus === 'failed') {
      borderStyle = 'rgba(244, 63, 94, 0.2)';
      backgroundStyle = 'rgba(244, 63, 94, 0.01)';
      iconGlowColor = 'hsl(var(--danger))';
      label = 'Failed';
      labelBg = 'rgba(244, 63, 94, 0.1)';
      labelColor = 'hsl(var(--danger))';
    }

    return (
      <div 
        style={{
          border: `1px solid ${borderStyle}`,
          background: backgroundStyle,
          boxShadow: shadowStyle,
          borderRadius: '12px',
          padding: '18px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          minHeight: '175px',
          backdropFilter: 'blur(12px)',
          position: 'relative',
          overflow: 'hidden',
          boxSizing: 'border-box'
        }}
        className={`glass-panel stage-card ${stageStatus === 'active' ? 'pulse-card' : ''}`}
      >
        {stageStatus === 'active' && (
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '2px',
            background: `linear-gradient(90deg, transparent, ${badgeColor}, transparent)`,
            animation: 'slide-glow 2s linear infinite'
          }} />
        )}

        {/* Card Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ 
            width: '38px', 
            height: '38px', 
            borderRadius: '8px', 
            backgroundColor: 'rgba(255,255,255,0.02)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            color: iconGlowColor,
            transition: 'color 0.4s ease'
          }}>
            <IconComponent size={20} className={stageStatus === 'active' ? 'pulse-icon' : ''} />
          </div>
          <span style={{
            fontSize: '0.7rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            padding: '3px 8px',
            borderRadius: '12px',
            backgroundColor: labelBg,
            color: labelColor,
            letterSpacing: '0.04em'
          }}>
            {label}
          </span>
        </div>

        {/* Card Title Details */}
        <div style={{ margin: '14px 0' }}>
          <h4 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'white' }}>{title}</h4>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px', fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>
            <span>SHA: <strong style={{ fontFamily: 'JetBrains Mono, monospace', color: 'hsl(var(--info))' }}>{activeDeployment ? activeDeployment.commit_sha : 'a3f4e2c'}</strong></span>
            <span>•</span>
            <span>Branch: <strong style={{ color: 'white' }}>{activeDeployment ? activeDeployment.branch : 'main'}</strong></span>
          </div>
        </div>

        {/* Card Duration Progress Footer */}
        <div style={{ 
          borderTop: '1px solid rgba(255, 255, 255, 0.04)', 
          paddingTop: '8px', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          fontSize: '0.78rem',
          color: 'hsl(var(--text-secondary))'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={12} color="hsl(var(--text-muted))" />
            <span>{stageStatus === 'idle' ? '0s' : `${activeDeployment ? activeDeployment.elapsed : 0}s elapsed`}</span>
          </div>
          <span style={{ fontWeight: 800, color: 'white' }}>
            {stageStatus === 'passed' ? '100%' : stageStatus === 'idle' ? '0%' : `${progressVal}%`}
          </span>
        </div>
      </div>
    );
  };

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
            Pipeline Deployments Manager
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', marginTop: '4px' }}>
            Trigger zero-downtime micro-service rollouts and inspect build test logs.
          </p>
        </div>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <button onClick={fetchDeployments} className="btn-secondary" style={{ padding: '8px 14px' }}>
            <RefreshCw size={16} />
            <span>Sync</span>
          </button>
          
          <button 
            onClick={() => setTriggerModalOpen(true)} 
            className="btn-primary" 
            style={{ padding: '8px 16px' }}
          >
            <Plus size={16} />
            <span>Manual Trigger</span>
          </button>
        </div>
      </div>

      {/* 🔴 PIPELINE CRITICAL ERROR POPUP */}
      {errorPopup && (
        <div 
          className="glass-panel"
          style={{
            border: '1px solid rgba(244, 63, 94, 0.3)',
            background: 'linear-gradient(135deg, rgba(244, 63, 94, 0.1) 0%, rgba(19, 27, 46, 0.95) 100%)',
            boxShadow: '0 12px 40px -8px rgba(244, 63, 94, 0.25)',
            borderRadius: '12px',
            padding: '20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
            animation: 'slide-down 0.4s ease-out'
          }}
        >
          <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
            <div style={{ 
              width: '40px', 
              height: '40px', 
              borderRadius: '8px', 
              backgroundColor: 'rgba(244, 63, 94, 0.1)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              color: 'hsl(var(--danger))',
              flexShrink: 0
            }}>
              <AlertOctagon size={24} />
            </div>
            <div>
              <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'white' }}>
                Pipeline Rollout Failed ({errorPopup.version})
              </h4>
              <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', marginTop: '4px', lineHeight: '1.4' }}>
                Critical Gate Error: <code style={{ fontFamily: 'JetBrains Mono, monospace', color: '#fda4af', backgroundColor: 'rgba(244,63,94,0.1)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.78rem' }}>{errorPopup.error}</code>
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button 
              onClick={() => setErrorPopup(null)} 
              className="btn-secondary" 
              style={{ padding: '8px 14px', fontSize: '0.85rem' }}
            >
              Dismiss
            </button>
            <button 
              onClick={handleRetry} 
              className="btn-primary" 
              style={{ 
                padding: '8px 16px', 
                fontSize: '0.85rem',
                backgroundColor: 'hsl(var(--danger))',
                borderColor: 'hsl(var(--danger))',
                boxShadow: '0 4px 12px rgba(244,63,94,0.3)'
              }}
            >
              <RefreshCw size={14} style={{ marginRight: '6px' }} />
              Retry Rollout
            </button>
          </div>
        </div>
      )}

      {/* 🚀 REAL-TIME LIVE DEPLOYMENT STATUS DASHBOARD */}
      <GlassCard hoverEffect={false}>
        <div style={{ padding: '24px', boxSizing: 'border-box' }}>
          
          {/* Header & Connection Status */}
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'center', marginBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span className="pulse-dot success" style={{ width: '8px', height: '8px' }} />
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'white', letterSpacing: '-0.01em' }}>
                Live Deployment Telemetry Observer
              </h3>
            </div>
            {activeDeployment && (
              <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', backgroundColor: 'rgba(255,255,255,0.03)', padding: '4px 12px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                Active Target: <strong style={{ color: 'hsl(var(--primary))' }}>{activeDeployment.environment.toUpperCase()}</strong> ({activeDeployment.version})
              </span>
            )}
          </div>

          {/* Master Progress Bar */}
          {activeDeployment && (
            <div style={{ marginBottom: '28px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '8px', color: 'hsl(var(--text-secondary))' }}>
                <span>Pipeline Stage: <strong style={{ color: 'white' }}>{activeDeployment.stage}</strong></span>
                <span>{activeDeployment.progress}% Complete</span>
              </div>
              <div style={{ height: '6px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                <div 
                  style={{ 
                    height: '100%', 
                    width: `${activeDeployment.progress}%`, 
                    background: activeDeployment.status === 'failed' 
                      ? 'linear-gradient(90deg, hsl(var(--danger)), #f43f5e)' 
                      : 'linear-gradient(90deg, hsl(var(--primary)), hsl(var(--info)))',
                    borderRadius: '3px',
                    transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)'
                  }} 
                />
              </div>
            </div>
          )}

          {/* 5-Stage Responsive Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
            width: '100%',
            boxSizing: 'border-box'
          }}>
            {renderStageCard('build', '1. Code Compilation (Build)', Hammer, '#eab308', 35)}
            {renderStageCard('testing', '2. Automated Testing', Activity, '#38bdf8', 60)}
            {renderStageCard('deploying', '3. Container Rollout', RefreshCw, '#f97316', 85)}
            {renderStageCard('success', '4. Pipeline Success', CheckCircle2, '#10b981', 100)}
            {renderStageCard('failed', '5. Pipeline Failed', XCircle, '#f43f5e', 100)}
          </div>

        </div>
      </GlassCard>

      {/* ── ONE-CLICK ROLLBACK SYSTEM ─────────────────────────────────── */}
      <RollbackDashboard token={token} />

      {/* ── BLUE-GREEN DEPLOYMENT SIMULATOR ─────────────────────────────── */}
      <BlueGreenSimulator token={token} />

      {/* ── Deployment History CRUD Table ──────────────────────────────── */}
      <GlassCard hoverEffect={false}>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'hsl(var(--text-secondary))' }}>
            Syncing deployment history...
          </div>
        ) : deployments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'hsl(var(--text-muted))' }}>
            No deployments found in the database logs. Click 'Manual Trigger' to roll out the initial version.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid hsl(var(--border))', color: 'hsl(var(--text-secondary))' }}>
                  <th style={{ padding: '12px', fontWeight: 600 }}>BUILD ID</th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>ENV</th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>VERSION</th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>COMMIT</th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>TRIGGERED BY</th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>DURATION</th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>STATUS</th>
                  <th style={{ padding: '12px', fontWeight: 600, textAlign: 'right' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {deployments.map((deploy) => {
                  let statusBg = 'rgba(16, 185, 129, 0.1)';
                  let statusText = 'hsl(var(--success))';
                  if (deploy.status === 'failed') {
                    statusBg = 'rgba(244, 63, 94, 0.1)';
                    statusText = 'hsl(var(--danger))';
                  } else if (deploy.status === 'in_progress') {
                    statusBg = 'rgba(14, 165, 233, 0.1)';
                    statusText = 'hsl(var(--info))';
                  } else if (deploy.status === 'rolled_back') {
                    statusBg = 'rgba(251, 191, 36, 0.1)';
                    statusText = 'hsl(var(--warning))';
                  }

                  return (
                    <tr 
                      key={deploy.id}
                      style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.03)', color: 'white' }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.01)'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <td style={{ padding: '14px 12px', fontWeight: 700, color: 'hsl(var(--primary))' }}>
                        #{deploy.id}
                      </td>
                      <td style={{ padding: '14px 12px' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'hsl(var(--text-secondary))' }}>
                          {deploy.environment}
                        </span>
                      </td>
                      <td style={{ padding: '14px 12px', fontWeight: 600 }}>
                        {deploy.version}
                      </td>
                      <td style={{ padding: '14px 12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <GitPullRequest size={14} color="hsl(var(--text-muted))" />
                          <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.8rem', color: 'hsl(var(--info))' }}>
                            {deploy.commit_sha}
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '14px 12px', color: 'hsl(var(--text-secondary))' }}>
                        {deploy.triggered_by}
                      </td>
                      <td style={{ padding: '14px 12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', color: 'hsl(var(--text-muted))' }}>
                          <Clock size={12} />
                          <span>{deploy.duration}s</span>
                        </div>
                      </td>
                      <td style={{ padding: '14px 12px' }}>
                        <span 
                          style={{ 
                            fontSize: '0.75rem', 
                            fontWeight: 700, 
                            padding: '3px 8px', 
                            borderRadius: '12px', 
                            backgroundColor: statusBg, 
                            color: statusText,
                            textTransform: 'uppercase',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <span className={`pulse-dot ${deploy.status === 'success' ? 'success' : deploy.status === 'failed' ? 'failed' : deploy.status === 'in_progress' ? 'in-progress' : 'warning'}`} style={{ transform: 'scale(0.6)' }} />
                          {deploy.status.replace('_', ' ')}
                        </span>
                      </td>
                      
                      {/* CRUD Actions column */}
                      <td style={{ padding: '14px 12px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                          
                          {/* VIEW LOGS */}
                          <button 
                            onClick={() => openLogModal(deploy.version, deploy.logs)}
                            title="Inspect Test & Deploy Logs"
                            style={{ padding: '6px', borderRadius: '4px', border: '1px solid hsl(var(--border))', background: 'rgba(255,255,255,0.02)', color: '#cbd5e1', cursor: 'pointer' }}
                          >
                            <TermIcon size={14} />
                          </button>

                          {/* UPDATE (Developer / Admin) */}
                          <button 
                            onClick={() => openEditModal(deploy)}
                            title="Modify Status / Logs"
                            style={{ padding: '6px', borderRadius: '4px', border: '1px solid hsl(var(--border))', background: 'rgba(255,255,255,0.02)', color: 'hsl(var(--info))', cursor: 'pointer' }}
                          >
                            <Edit size={14} />
                          </button>

                          {/* DELETE (Admin only) */}
                          <button 
                            onClick={() => handleDelete(deploy.id)}
                            title="Purge Record (Admin Only)"
                            style={{ padding: '6px', borderRadius: '4px', border: '1px solid hsl(var(--border))', background: 'rgba(244,63,94,0.03)', color: 'hsl(var(--danger))', cursor: 'pointer' }}
                          >
                            <Trash2 size={14} />
                          </button>

                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      {/* MODAL 1: TRIGGER NEW DEPLOYMENT FORM */}
      <Modal isOpen={triggerModalOpen} onClose={() => setTriggerModalOpen(false)} title="Manually Trigger DevOps CI/CD Rollout">
        <form onSubmit={handleTrigger} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'hsl(var(--text-secondary))', display: 'block', marginBottom: '6px' }}>
                Environment Target
              </label>
              <select className="form-input" value={env} onChange={(e) => setEnv(e.target.value)}>
                <option value="production">Production Server (Zero-Downtime)</option>
                <option value="staging">Staging Sandbox</option>
                <option value="development">Developer Workspace</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'hsl(var(--text-secondary))', display: 'block', marginBottom: '6px' }}>
                Release Version
              </label>
              <input type="text" className="form-input" value={version} onChange={(e) => setVersion(e.target.value)} required />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'hsl(var(--text-secondary))', display: 'block', marginBottom: '6px' }}>
                Git Commit SHA
              </label>
              <input type="text" className="form-input" value={sha} onChange={(e) => setSha(e.target.value)} required />
            </div>
            <div>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'hsl(var(--text-secondary))', display: 'block', marginBottom: '6px' }}>
                Triggered By
              </label>
              <input type="text" className="form-input" value={triggeredBy} onChange={(e) => setTriggeredBy(e.target.value)} required />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'hsl(var(--text-secondary))', display: 'block', marginBottom: '6px' }}>
              Commit Log Description
            </label>
            <input type="text" className="form-input" value={message} onChange={(e) => setMessage(e.target.value)} required />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" onClick={() => setTriggerModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <Play size={16} />
              <span>Simulate Rollout Pipeline</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: TERMINAL CONSOLE LOGS VIEW */}
      <Modal isOpen={logModalOpen} onClose={() => setLogModalOpen(false)} title={`CI/CD Terminal logs for rollout version: ${selectedVersion}`} size="large">
        <div className="terminal-view">
          {selectedLogs.split('\n').map((line, idx) => {
            let className = '';
            if (line.includes('✔') || line.includes('passed') || line.includes('complete') || line.includes('Passed') || line.includes('passed successfully')) className = 'log-success';
            else if (line.includes('🚀') || line.includes('📥') || line.includes('🐳') || line.includes('📦') || line.includes('🔒')) className = 'log-info';
            else if (line.includes('Error') || line.includes('failed')) className = 'log-error';
            else if (line.includes('warning') || line.includes('warning:')) className = 'log-warning';

            return (
              <div key={idx} className={className}>
                {line}
              </div>
            );
          })}
        </div>
      </Modal>

      {/* MODAL 3: EDIT DEPLOYMENT STATUS / LOGS */}
      <Modal isOpen={editModalOpen} onClose={() => setEditModalOpen(false)} title="Update Deployment Telemetry Record">
        <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'hsl(var(--text-secondary))', display: 'block', marginBottom: '6px' }}>
                Pipeline Outcome Status
              </label>
              <select className="form-input" value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                <option value="success">Success (Passed Gates)</option>
                <option value="failed">Failed (Rollback Triggered)</option>
                <option value="in_progress">In Progress (Testing Stages)</option>
                <option value="rolled_back">Rolled Back (Previous Stable)</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'hsl(var(--text-secondary))', display: 'block', marginBottom: '6px' }}>
                Pipeline Elapsed Duration (seconds)
              </label>
              <input type="number" className="form-input" value={editDuration} onChange={(e) => setEditDuration(parseInt(e.target.value))} required />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'hsl(var(--text-secondary))', display: 'block', marginBottom: '6px' }}>
              Execution Console Output Logs
            </label>
            <textarea 
              className="form-input" 
              value={editLogs} 
              onChange={(e) => setEditLogs(e.target.value)} 
              rows={8}
              style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.8rem', resize: 'vertical' }}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" onClick={() => setEditModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <span>Save Record Changes</span>
            </button>
          </div>
        </form>
      </Modal>

    </div>
  );
};

export default Deployments;
