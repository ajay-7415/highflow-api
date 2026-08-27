import React from 'react';
import type { StatusCodeBadge } from '../../types';

interface ResponseViewerProps {
  responseTime: string;
  statusCodeBadge: StatusCodeBadge;
  serverResponseJson: string;
}

export const ResponseViewer: React.FC<ResponseViewerProps> = React.memo(
  ({ responseTime, statusCodeBadge, serverResponseJson }) => {
    return (
      <div className="output-container">
        <div className="output-header">
          <span>
            Server Response (<span>{responseTime}</span>)
          </span>
          <span className={`status-code-badge ${statusCodeBadge.type}`}>
            {statusCodeBadge.text}
          </span>
        </div>
        <pre className="json-viewer">{serverResponseJson}</pre>
      </div>
    );
  },
);

ResponseViewer.displayName = 'ResponseViewer';
