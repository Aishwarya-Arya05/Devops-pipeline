'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { RotateCcw, CheckCircle2, XCircle, Clock, GitCommit, Shield, Eye, GitCompare, AlertTriangle, X, ChevronRight, Loader2, Package, Activity, Zap, Server } from 'lucide-react';
import io from 'socket.io-client';

// ── Toast System ─────────────────────────────────────────────────────────────
let toastId = 0;
const ToastContainer = ({ toasts, removeToast }) => (
  <div className="toast-container">
    {toasts.map(t => (
      <div key={t.id} className={`toast ${t.type}`}>
        <span style={{ fontSize: '1.1rem' }}>{t.type === 'success' ? '✅' : t.type === 'error' ? '❌' : 'ℹ️'}</span>
        <div>
          <div style={{ fontWeight: 700, color: 'white', marginBottom: '2px' }}>{t.title}</div>
          <div style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.82rem' }}>{t.message}</div>
        </div>
        <button onClick={() => removeToast(t.id)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--text-muted))', padding: '0 0 0 8px' }}><X size={14}/></button>
      </div>
    ))}
  </div>
);

// ── Rollback Progress Modal ───────────────────────────────────────────────────
const STAGES = [
  { key: 'preparing',  label: 'Preparing Rollback',     icon: Package },
  { key: 'pulling',    label: 'Pulling Previous Image',  icon: Server  },
  { key: 'restarting', label: 'Restarting Services',     icon: RotateCcw },
  { key: 'health',     label: 'Health Verification',     icon: Activity },
  { key: 'traffic',    label: 'Traffic Switch',          icon: Zap      },
  { key: 'completed',  label: 'Rollback Completed',      icon: CheckCircle2 },
];

const RollbackProgressModal = ({ rollbackState, onClose }) => {
  if (!rollbackState) return null;
  const { stageIndex, progress, targetVersion, status, error } = rollbackState;
  const isDone   = status === 'success';
  const isFailed = status === 'failed';

  return (
    <div style={{ position:'fixed', inset:0, zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', background:'rgba(5,8,15,0.85)', backdropFilter:'blur(8px)' }}>
      <div className="glass-panel" style={{ width:'min(520px,94vw)', padding:'32px', animation:'slide-down 0.35s ease' }}>
        {/* Header */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'24px' }}>
          <div>
            <h3 style={{ fontSize:'1.15rem', fontWeight:800, color:'white' }}>
              {isDone ? '✅ Rollback Complete' : isFailed ? '❌ Rollback Failed' : '⟳ Rollback In Progress'}
            </h3>
            <p style={{ fontSize:'0.8rem', color:'hsl(var(--text-secondary))', marginTop:'4px' }}>
              Target: <strong style={{ color:'hsl(var(--info))' }}>{targetVersion}</strong>
            </p>
          </div>
          {(isDone || isFailed) && (
            <button onClick={onClose} className="btn-secondary" style={{ padding:'6px 14px', fontSize:'0.82rem' }}>Close</button>
          )}
        </div>

        {/* Master progress bar */}
        <div style={{ marginBottom:'24px' }}>
          <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.82rem', color:'hsl(var(--text-secondary))', marginBottom:'6px' }}>
            <span>Pipeline Progress</span><span>{progress}%</span>
          </div>
          <div style={{ height:'5px', background:'rgba(255,255,255,0.05)', borderRadius:'3px', overflow:'hidden' }}>
            <div style={{ height:'100%', width:`${progress}%`, background: isFailed ? 'hsl(var(--danger))' : isDone ? 'hsl(var(--success))' : 'linear-gradient(90deg,hsl(var(--primary)),hsl(var(--info)))', borderRadius:'3px', transition:'width 0.7s ease' }}/>
          </div>
        </div>

        {/* Steps */}
        <div style={{ display:'flex', flexDirection:'column', gap:0 }}>
          {STAGES.map((stage, i) => {
            const Icon = stage.icon;
            const isDoneStep   = i < stageIndex || (isDone && i <= stageIndex);
            const isActiveStep = i === stageIndex && !isDone && !isFailed;
            const isFailedStep = isFailed && i === stageIndex;
            const circleClass  = isFailedStep ? 'failed' : isActiveStep ? 'active' : isDoneStep ? 'done' : '';

            return (
              <div key={stage.key}>
                <div style={{ display:'flex', alignItems:'center', gap:'14px', padding:'10px 0' }}>
                  <div className={`rollback-step-circle ${circleClass}`}>
                    {isDoneStep && !isActiveStep ? <CheckCircle2 size={16}/> : isFailedStep ? <XCircle size={16}/> : isActiveStep ? <Loader2 size={14} className="animate-spin"/> : <span style={{ fontSize:'0.75rem' }}>{i+1}</span>}
                  </div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:600, fontSize:'0.88rem', color: isDoneStep ? 'hsl(var(--success))' : isActiveStep ? 'white' : isFailedStep ? 'hsl(var(--danger))' : 'hsl(var(--text-muted))' }}>{stage.label}</div>
                  </div>
                  {isDoneStep && !isActiveStep && <CheckCircle2 size={14} color="hsl(var(--success))"/>}
                  {isActiveStep && <Loader2 size={14} color="hsl(var(--primary))" className="animate-spin"/>}
                </div>
                {i < STAGES.length - 1 && (
                  <div style={{ marginLeft:'17px', height:'20px', width:'2px', background: isDoneStep ? 'hsl(var(--success))' : 'rgba(255,255,255,0.06)', transition:'background 0.5s ease' }}/>
                )}
              </div>
            );
          })}
        </div>

        {/* Error detail */}
        {isFailed && error && (
          <div style={{ marginTop:'20px', padding:'12px', borderRadius:'8px', background:'rgba(244,63,94,0.08)', border:'1px solid rgba(244,63,94,0.2)' }}>
            <p style={{ fontSize:'0.82rem', color:'#fda4af', fontFamily:'JetBrains Mono,monospace' }}>{error}</p>
          </div>
        )}
      </div>
    </div>
  );
};

// ── Confirm Modal ─────────────────────────────────────────────────────────────
const ConfirmModal = ({ target, current, onConfirm, onClose, loading }) => (
  <div style={{ position:'fixed', inset:0, zIndex:900, display:'flex', alignItems:'center', justifyContent:'center', background:'rgba(5,8,15,0.8)', backdropFilter:'blur(8px)' }}>
    <div className="glass-panel" style={{ width:'min(460px,92vw)', padding:'28px', animation:'slide-down 0.3s ease' }}>
      <div style={{ display:'flex', gap:'14px', marginBottom:'20px' }}>
        <div style={{ width:'44px', height:'44px', borderRadius:'10px', background:'rgba(234,179,8,0.1)', border:'1px solid rgba(234,179,8,0.2)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
          <AlertTriangle size={22} color="#eab308"/>
        </div>
        <div>
          <h3 style={{ fontSize:'1.1rem', fontWeight:800, color:'white' }}>Rollback to {target?.version}?</h3>
          <p style={{ fontSize:'0.82rem', color:'hsl(var(--text-secondary))', marginTop:'4px' }}>This action will restore a previous deployment.</p>
        </div>
      </div>

      <div style={{ background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.05)', borderRadius:'8px', padding:'14px', marginBottom:'20px', display:'flex', flexDirection:'column', gap:'8px' }}>
        {[['Current version', current?.version || 'N/A', 'hsl(var(--warning))'], ['Target version', target?.version, 'hsl(var(--success))'], ['Environment', target?.environment, 'white'], ['Commit', target?.commit_sha, 'hsl(var(--info))']].map(([label, value, color]) => (
          <div key={label} style={{ display:'flex', justifyContent:'space-between', fontSize:'0.85rem' }}>
            <span style={{ color:'hsl(var(--text-secondary))' }}>{label}</span>
            <strong style={{ color, fontFamily: label==='Commit'?'JetBrains Mono,monospace':undefined }}>{value}</strong>
          </div>
        ))}
      </div>

      <p style={{ fontSize:'0.82rem', color:'hsl(var(--text-muted))', marginBottom:'20px', lineHeight:'1.5' }}>
        The pipeline will pull the previous Docker image, gracefully stop current containers, restart services, run health checks, and switch traffic automatically.
      </p>

      <div style={{ display:'flex', justifyContent:'flex-end', gap:'10px' }}>
        <button onClick={onClose} className="btn-secondary" disabled={loading}>Cancel</button>
        <button onClick={onConfirm} className="btn-primary" disabled={loading} style={{ minWidth:'130px', justifyContent:'center' }}>
          {loading ? <><Loader2 size={14} className="animate-spin"/>Initiating…</> : <><RotateCcw size={14}/>Confirm Rollback</>}
        </button>
      </div>
    </div>
  </div>
);

// ── Version Card ──────────────────────────────────────────────────────────────
const VersionCard = ({ deploy, currentVersion, onRollback, onViewDetails, onCompare, isRollingBack }) => {
  const isCurrent  = deploy.version === currentVersion;
  const healthOk   = deploy.status === 'success';
  const imageTag   = `ghcr.io/devops-lpu/${deploy.environment}-app:${deploy.version}`;
  const ts         = new Date(deploy.created_at);
  const timeStr    = ts.toLocaleString('en-IN', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' });

  return (
    <div className="glass-panel rollback-version-card" style={{ padding:'20px', border:`1px solid ${isCurrent ? 'rgba(59,130,246,0.25)' : 'rgba(255,255,255,0.04)'}`, position:'relative', overflow:'hidden' }}>
      {isCurrent && (
        <div style={{ position:'absolute', top:0, left:0, right:0, height:'2px', background:'linear-gradient(90deg,hsl(var(--primary)),hsl(var(--info)))' }}/>
      )}

      {/* Version & badge row */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'14px' }}>
        <div>
          <div style={{ display:'flex', alignItems:'center', gap:'8px', flexWrap:'wrap' }}>
            <span style={{ fontSize:'1rem', fontWeight:800, color:'white' }}>{deploy.version}</span>
            {isCurrent && <span style={{ fontSize:'0.68rem', fontWeight:800, padding:'2px 8px', borderRadius:'10px', background:'rgba(59,130,246,0.15)', color:'hsl(var(--primary))', textTransform:'uppercase', letterSpacing:'0.05em' }}>Current</span>}
          </div>
          <span style={{ fontSize:'0.75rem', color:'hsl(var(--text-muted))', marginTop:'2px', display:'block' }}>{deploy.environment}</span>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:'6px', fontSize:'0.72rem', fontWeight:700, padding:'3px 8px', borderRadius:'10px', background: healthOk ? 'rgba(16,185,129,0.1)' : 'rgba(244,63,94,0.1)', color: healthOk ? 'hsl(var(--success))' : 'hsl(var(--danger))' }}>
          <span className={`pulse-dot ${healthOk?'success':'failed'}`} style={{ width:'6px', height:'6px', transform:'scale(0.7)' }}/>
          {healthOk ? 'Healthy' : 'Unhealthy'}
        </div>
      </div>

      {/* Meta rows */}
      <div style={{ display:'flex', flexDirection:'column', gap:'6px', marginBottom:'16px', fontSize:'0.8rem' }}>
        <div style={{ display:'flex', alignItems:'center', gap:'8px', color:'hsl(var(--text-secondary))' }}>
          <Package size={12} color="hsl(var(--text-muted))"/>
          <span style={{ fontFamily:'JetBrains Mono,monospace', fontSize:'0.72rem', color:'hsl(var(--info))', wordBreak:'break-all' }}>{imageTag}</span>
        </div>
        <div style={{ display:'flex', gap:'16px', flexWrap:'wrap' }}>
          <span style={{ display:'flex', alignItems:'center', gap:'5px', color:'hsl(var(--text-muted))' }}>
            <GitCommit size={12}/>{deploy.commit_sha}
          </span>
          <span style={{ display:'flex', alignItems:'center', gap:'5px', color:'hsl(var(--text-muted))' }}>
            <Clock size={12}/>{timeStr}
          </span>
        </div>
        <div style={{ color:'hsl(var(--text-muted))', fontSize:'0.75rem', fontStyle:'italic', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
          {deploy.commit_message}
        </div>
      </div>

      {/* Action buttons */}
      <div style={{ display:'flex', gap:'8px', flexWrap:'wrap' }}>
        <button onClick={() => onViewDetails(deploy)} title="View Details" style={{ flex:1, minWidth:'80px', padding:'7px', borderRadius:'7px', border:'1px solid rgba(255,255,255,0.06)', background:'rgba(255,255,255,0.02)', color:'hsl(var(--text-secondary))', cursor:'pointer', fontSize:'0.78rem', display:'flex', alignItems:'center', justifyContent:'center', gap:'5px', fontWeight:600 }}>
          <Eye size={13}/>Details
        </button>
        <button onClick={() => onCompare(deploy)} title="Compare" style={{ flex:1, minWidth:'80px', padding:'7px', borderRadius:'7px', border:'1px solid rgba(59,130,246,0.15)', background:'rgba(59,130,246,0.05)', color:'hsl(var(--primary))', cursor:'pointer', fontSize:'0.78rem', display:'flex', alignItems:'center', justifyContent:'center', gap:'5px', fontWeight:600 }}>
          <GitCompare size={13}/>Compare
        </button>
        {!isCurrent && (
          <button onClick={() => onRollback(deploy)} disabled={isRollingBack} title="One-Click Rollback" style={{ flex:1, minWidth:'80px', padding:'7px', borderRadius:'7px', border:'1px solid rgba(234,179,8,0.2)', background:'rgba(234,179,8,0.06)', color:'#eab308', cursor: isRollingBack ? 'not-allowed' : 'pointer', fontSize:'0.78rem', display:'flex', alignItems:'center', justifyContent:'center', gap:'5px', fontWeight:700, opacity: isRollingBack ? 0.5 : 1 }}>
            <RotateCcw size={13}/>Rollback
          </button>
        )}
      </div>
    </div>
  );
};

// ── Details Drawer ────────────────────────────────────────────────────────────
const DetailsModal = ({ deploy, onClose }) => {
  if (!deploy) return null;
  return (
    <div style={{ position:'fixed', inset:0, zIndex:800, display:'flex', alignItems:'center', justifyContent:'center', background:'rgba(5,8,15,0.75)', backdropFilter:'blur(6px)' }}>
      <div className="glass-panel" style={{ width:'min(600px,94vw)', maxHeight:'80vh', display:'flex', flexDirection:'column', animation:'slide-down 0.3s ease' }}>
        <div style={{ padding:'20px 24px', borderBottom:'1px solid rgba(255,255,255,0.05)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <h3 style={{ fontWeight:800, color:'white' }}>Deployment Details — {deploy.version}</h3>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'hsl(var(--text-muted))' }}><X size={18}/></button>
        </div>
        <div style={{ padding:'20px 24px', overflowY:'auto', flex:1 }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px', marginBottom:'16px' }}>
            {[['Environment', deploy.environment], ['Status', deploy.status], ['Commit SHA', deploy.commit_sha], ['Duration', `${deploy.duration}s`], ['Triggered By', deploy.triggered_by], ['Deployed At', new Date(deploy.created_at).toLocaleString()]].map(([k,v]) => (
              <div key={k} style={{ background:'rgba(255,255,255,0.02)', borderRadius:'8px', padding:'10px 12px' }}>
                <div style={{ fontSize:'0.72rem', color:'hsl(var(--text-muted))', marginBottom:'3px', textTransform:'uppercase', letterSpacing:'0.04em' }}>{k}</div>
                <div style={{ fontSize:'0.88rem', fontWeight:600, color:'white', wordBreak:'break-all' }}>{v}</div>
              </div>
            ))}
          </div>
          {deploy.logs && (
            <div>
              <div style={{ fontSize:'0.78rem', color:'hsl(var(--text-muted))', marginBottom:'8px', textTransform:'uppercase', letterSpacing:'0.04em' }}>Execution Logs</div>
              <div className="terminal-view" style={{ fontSize:'0.78rem' }}>{deploy.logs}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ── Main RollbackDashboard ────────────────────────────────────────────────────
const RollbackDashboard = ({ token }) => {
  const [stableDeployments, setStableDeployments] = useState([]);
  const [currentDeployment, setCurrentDeployment] = useState(null);
  const [loading, setLoading] = useState(true);

  const [confirmTarget, setConfirmTarget]   = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [rollbackState, setRollbackState]   = useState(null);
  const [detailsDeploy, setDetailsDeploy]   = useState(null);

  const [toasts, setToasts] = useState([]);
  const [isRollingBack, setIsRollingBack]   = useState(false);

  const addToast = useCallback((type, title, message, duration = 5000) => {
    const id = ++toastId;
    setToasts(p => [...p, { id, type, title, message }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), duration);
  }, []);

  const removeToast = useCallback(id => setToasts(p => p.filter(t => t.id !== id)), []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [stableRes, currentRes] = await Promise.all([
        fetch('/api/deployments/stable'),
        fetch('/api/deployments/current'),
      ]);
      if (stableRes.ok)  setStableDeployments((await stableRes.json()).data || []);
      if (currentRes.ok) setCurrentDeployment((await currentRes.json()).data || null);
    } catch (e) {
      addToast('error', 'Fetch Failed', e.message);
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  // Socket.io subscription
  useEffect(() => {
    fetchData();
    const socket = io(window.location.origin, { transports: ['websocket', 'polling'] });

    socket.on('rollback-progress', data => {
      setRollbackState(prev => ({
        ...prev,
        stageIndex: data.stageIndex,
        stageKey:   data.stageKey,
        progress:   data.progress,
        elapsed:    data.elapsed,
        targetVersion: data.targetVersion,
        status:     'in_progress',
      }));
    });

    socket.on('rollback-success', data => {
      setIsRollingBack(false);
      setRollbackState(prev => ({ ...prev, status: 'success', progress: 100, stageIndex: 5 }));
      addToast('success', 'Rollback Complete', `Traffic successfully switched to ${data.targetVersion}`);
      fetchData();
    });

    socket.on('rollback-failed', data => {
      setIsRollingBack(false);
      setRollbackState(prev => ({ ...prev, status: 'failed', error: data.error }));
      addToast('error', 'Rollback Failed', data.error || 'An unexpected error occurred during rollback.');
    });

    return () => socket.disconnect();
  }, [fetchData, addToast]);

  const handleRollbackClick = (deploy) => {
    if (isRollingBack) { addToast('info', 'Blocked', 'A rollback is already in progress.'); return; }
    setConfirmTarget(deploy);
  };

  const handleConfirm = async () => {
    if (!confirmTarget) return;
    setConfirmLoading(true);
    try {
      const res = await fetch(`/api/deployments/rollback/${encodeURIComponent(confirmTarget.version)}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Rollback request failed');

      setIsRollingBack(true);
      setConfirmTarget(null);
      setRollbackState({ rollbackId: data.data.rollbackId, targetVersion: confirmTarget.version, stageIndex: 0, progress: 5, status: 'in_progress', error: null });
      addToast('info', 'Rollback Initiated', `Rolling back to ${confirmTarget.version}…`);
    } catch (e) {
      addToast('error', 'Failed to Start Rollback', e.message);
    } finally {
      setConfirmLoading(false);
    }
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'20px' }}>
      {/* Header */}
      <div className="glass-panel" style={{ padding:'20px 24px', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:'12px', background:'rgba(19,27,46,0.75)' }}>
        <div>
          <h3 style={{ fontSize:'1.1rem', fontWeight:800, color:'white', display:'flex', alignItems:'center', gap:'8px' }}>
            <RotateCcw size={18} color="hsl(var(--warning))"/>One-Click Rollback System
          </h3>
          <p style={{ fontSize:'0.82rem', color:'hsl(var(--text-secondary))', marginTop:'3px' }}>
            Instantly restore any previous stable deployment. Current live version:&nbsp;
            <strong style={{ color:'hsl(var(--primary))' }}>{currentDeployment?.version || '—'}</strong>
          </p>
        </div>
        <div style={{ display:'flex', gap:'10px', alignItems:'center' }}>
          {isRollingBack && (
            <span style={{ fontSize:'0.8rem', color:'hsl(var(--warning))', display:'flex', alignItems:'center', gap:'6px', padding:'5px 12px', borderRadius:'8px', background:'rgba(234,179,8,0.08)', border:'1px solid rgba(234,179,8,0.2)' }}>
              <Loader2 size={13} className="animate-spin"/>Rollback in progress…
            </span>
          )}
          <button onClick={fetchData} className="btn-secondary" style={{ padding:'7px 14px', fontSize:'0.82rem' }}>
            <Shield size={14}/>Refresh
          </button>
        </div>
      </div>

      {/* Stats row */}
      {!loading && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))', gap:'12px' }}>
          {[
            ['Stable Versions', stableDeployments.length, 'hsl(var(--success))', CheckCircle2],
            ['Current Version', currentDeployment?.version || '—', 'hsl(var(--primary))', Zap],
            ['Environment', currentDeployment?.environment || '—', 'hsl(var(--info))', Server],
            ['Last Deploy', currentDeployment ? new Date(currentDeployment.created_at).toLocaleDateString('en-IN') : '—', 'hsl(var(--warning))', Clock],
          ].map(([label, value, color, Icon]) => (
            <div key={label} className="glass-panel" style={{ padding:'14px 16px', display:'flex', alignItems:'center', gap:'12px' }}>
              <Icon size={20} color={color}/>
              <div>
                <div style={{ fontSize:'0.7rem', color:'hsl(var(--text-muted))', textTransform:'uppercase', letterSpacing:'0.04em' }}>{label}</div>
                <div style={{ fontSize:'0.95rem', fontWeight:800, color:'white', marginTop:'2px' }}>{value}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Deployment grid */}
      {loading ? (
        <div className="glass-panel" style={{ padding:'48px', textAlign:'center', color:'hsl(var(--text-secondary))' }}>
          <Loader2 size={24} className="animate-spin" style={{ margin:'0 auto 12px' }}/>Loading stable deployments…
        </div>
      ) : stableDeployments.length === 0 ? (
        <div className="glass-panel" style={{ padding:'48px', textAlign:'center', color:'hsl(var(--text-muted))' }}>
          No stable deployments found. Trigger a successful pipeline to populate the rollback dashboard.
        </div>
      ) : (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))', gap:'16px' }}>
          {stableDeployments.map(d => (
            <VersionCard key={d.id} deploy={d} currentVersion={currentDeployment?.version} onRollback={handleRollbackClick} onViewDetails={setDetailsDeploy} onCompare={dep => addToast('info','Compare',`Comparing ${dep.version} ↔ ${currentDeployment?.version||'current'}`)} isRollingBack={isRollingBack}/>
          ))}
        </div>
      )}

      {/* Modals */}
      {confirmTarget && <ConfirmModal target={confirmTarget} current={currentDeployment} onConfirm={handleConfirm} onClose={() => setConfirmTarget(null)} loading={confirmLoading}/>}
      {rollbackState && <RollbackProgressModal rollbackState={rollbackState} onClose={() => setRollbackState(null)}/>}
      {detailsDeploy  && <DetailsModal deploy={detailsDeploy} onClose={() => setDetailsDeploy(null)}/>}

      {/* Toast container */}
      <ToastContainer toasts={toasts} removeToast={removeToast}/>
    </div>
  );
};

export default RollbackDashboard;
