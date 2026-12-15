import React from 'react';

interface NavbarProps {
  systemLive: boolean;
  isChecking?: boolean;
  streamLive?: boolean;
}

export const Navbar: React.FC<NavbarProps> = React.memo(({ systemLive, isChecking, streamLive }) => {
  const apiBase = (
    import.meta.env.VITE_API_BASE_URL ||
    (typeof window !== 'undefined' && window.location.hostname !== 'localhost'
      ? 'https://highflow-api.onrender.com'
      : '')
  ).replace(/\/$/, '');
  const swaggerUrl = `${apiBase || ''}/api/v1/docs`;
  const hostLabel = apiBase
    ? apiBase.replace(/^https?:\/\//, '')
    : 'Port 4000';

  return (
    <header className="navbar">
      <div className="brand">
        <div className="logo-badge">⚡</div>
        <div className="brand-text">
          <h1>
            HighFlow<span>API</span>
            <span className="react-badge">React 19</span>
          </h1>
          <span className="badge-tag">Enterprise GHL + n8n Automation Engine</span>
        </div>
      </div>
      <div className="header-actions">
        {streamLive && (
          <div className="system-status stream-indicator" title="Real-time Server-Sent Events stream connected">
            <span className="status-dot live-pulse"></span>
            <span className="status-text">📡 Live SSE Stream</span>
          </div>
        )}
        <div className="system-status">
          <span className={`status-dot ${systemLive ? 'live' : 'offline'}`}></span>
          <span className="status-text">
            {isChecking
              ? 'Checking...'
              : systemLive
                ? `API Reachable (${hostLabel})`
                : 'API Unavailable'}
          </span>
        </div>
        <a href={swaggerUrl} target="_blank" rel="noreferrer" className="btn btn-secondary">
          Swagger Docs
        </a>
      </div>
    </header>
  );
});

Navbar.displayName = 'Navbar';
