import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import Deployments from './pages/Deployments';
import SystemLogs from './pages/SystemLogs';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';

function App() {
  // Pre-authenticate as default admin to bypass login gate on boot
  const [user, setUser] = useState(null);
  const [token, setToken] = useState('');
  const [activePage, setActivePage] = useState('dashboard');
  const [showRegister, setShowRegister] = useState(false);
  const [serverHealth, setServerHealth] = useState({ status: 'OFFLINE' });

  // Load user session from localStorage on boot if available
  useEffect(() => {
    const storedUser = localStorage.getItem('lpu_devops_user');
    const storedToken = localStorage.getItem('lpu_devops_token');
    if (storedUser && storedToken) {
      setUser(JSON.parse(storedUser));
      setToken(storedToken);
    }
  }, []);

  // Poll system health endpoint every 5 seconds to update top status dot
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch('/health');
        if (res.ok) {
          const data = await res.json();
          setServerHealth(data);
        } else {
          setServerHealth({ status: 'DOWN' });
        }
      } catch (err) {
        setServerHealth({ status: 'OFFLINE' });
      }
    };

    checkHealth();
    const healthInterval = setInterval(checkHealth, 5000);
    return () => clearInterval(healthInterval);
  }, []);

  const handleLoginSuccess = (userData, jwtToken) => {
    setUser(userData);
    setToken(jwtToken);
    localStorage.setItem('lpu_devops_user', JSON.stringify(userData));
    localStorage.setItem('lpu_devops_token', jwtToken);
  };

  const handleLogout = () => {
    setUser(null);
    setToken('');
    localStorage.removeItem('lpu_devops_user');
    localStorage.removeItem('lpu_devops_token');
    setActivePage('dashboard');
  };

  // Render proper child page based on routing state
  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard />;
      case 'deployments':
        return <Deployments user={user} token={token} />;
      case 'logs':
        return <SystemLogs />;
      case 'profile':
        return <Profile user={user} />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      
      {/* Session Auth Gate */}
      {!user ? (
        <div style={{ padding: '24px', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {showRegister ? (
            <Register 
              onRegisterSuccess={handleLoginSuccess} 
              onToggleLogin={() => setShowRegister(false)} 
            />
          ) : (
            <Login 
              onLoginSuccess={handleLoginSuccess} 
              onToggleRegister={() => setShowRegister(true)} 
            />
          )}
        </div>
      ) : (
        /* Authenticated Session Dashboard Workspace */
        <div 
          style={{ 
            display: 'flex', 
            padding: '24px', 
            gap: '24px', 
            maxWidth: '1600px', 
            width: '100%', 
            margin: '0 auto', 
            flex: 1 
          }}
        >
          {/* Left Navigation Sidebar */}
          <Sidebar 
            activePage={activePage} 
            setActivePage={setActivePage} 
            user={user} 
            onLogout={handleLogout} 
          />

          {/* Right Workspace Area */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            {/* Top Navigation Headers & Stats Indicators */}
            <Navbar 
              user={user} 
              activePage={activePage} 
              serverHealth={serverHealth} 
            />

            {/* Content area */}
            <main style={{ flex: 1 }}>
              {renderPage()}
            </main>
          </div>
        </div>
      )}

      {/* Decorative glows in the grid background */}
      <div className="bottom-glow" />
    </div>
  );
}

export default App;
