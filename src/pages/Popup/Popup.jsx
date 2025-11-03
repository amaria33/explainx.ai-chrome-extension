import React, { useState, useEffect } from 'react';
import './Popup.css';

const Popup = () => {
  const [summaries, setSummaries] = useState([]);
  const [selectedSummary, setSelectedSummary] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [savedApiKey, setSavedApiKey] = useState('');
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    // Load summaries and API key from Chrome storage
    chrome.storage.local.get(['summaries', 'openai_api_key'], (result) => {
      setSummaries(result.summaries || []);
      if (result.openai_api_key) {
        setSavedApiKey(result.openai_api_key);
        setApiKey(result.openai_api_key);
      }
    });
  }, []);

  const deleteSummary = (id) => {
    const updatedSummaries = summaries.filter(s => s.id !== id);
    setSummaries(updatedSummaries);
    chrome.storage.local.set({ summaries: updatedSummaries });
    if (selectedSummary?.id === id) {
      setSelectedSummary(null);
    }
  };

  const clearAll = () => {
    setSummaries([]);
    setSelectedSummary(null);
    chrome.storage.local.set({ summaries: [] });
  };

  const saveApiKey = () => {
    if (!apiKey.trim()) {
      setSaveMessage('Please enter an API key');
      setTimeout(() => setSaveMessage(''), 3000);
      return;
    }

    chrome.storage.local.set({ openai_api_key: apiKey.trim() }, () => {
      setSavedApiKey(apiKey.trim());
      setSaveMessage('API key saved successfully!');
      setTimeout(() => {
        setSaveMessage('');
        setShowSettings(false);
      }, 2000);
    });
  };

  const removeApiKey = () => {
    chrome.storage.local.remove('openai_api_key', () => {
      setSavedApiKey('');
      setApiKey('');
      setSaveMessage('API key removed');
      setTimeout(() => setSaveMessage(''), 3000);
    });
  };

  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="explainx-popup">
      <div className="popup-header">
        <div className="header-logo">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="url(#gradient)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M2 17L12 22L22 17" stroke="url(#gradient)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M2 12L12 17L22 12" stroke="url(#gradient)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <defs>
              <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#667eea" />
                <stop offset="100%" stopColor="#764ba2" />
              </linearGradient>
            </defs>
          </svg>
          <h1>Explainx</h1>
        </div>
        <div className="header-actions">
          <button 
            className={`settings-btn ${savedApiKey ? 'has-key' : ''}`} 
            onClick={() => setShowSettings(!showSettings)}
            title={savedApiKey ? 'API Key configured' : 'Configure API Key'}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3"/>
              <path d="M12 1v6m0 6v6M4.2 4.2l4.3 4.3m7 7l4.3 4.3M1 12h6m6 0h6M4.2 19.8l4.3-4.3m7-7l4.3-4.3"/>
            </svg>
          </button>
          {summaries.length > 0 && (
            <button className="clear-all-btn" onClick={clearAll}>
              Clear All
            </button>
          )}
        </div>
      </div>

      <div className="popup-content">
        {showSettings ? (
          <div className="settings-section">
            <h3>OpenAI API Configuration</h3>
            <p className="settings-description">
              Enter your OpenAI API key to enable AI-powered summaries. Get your key from{' '}
              <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer">
                platform.openai.com
              </a>
            </p>
            
            <div className="api-key-input-group">
              <input
                type="password"
                className="api-key-input"
                placeholder="sk-..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
              <div className="api-key-actions">
                <button className="btn-save" onClick={saveApiKey}>
                  Save Key
                </button>
                {savedApiKey && (
                  <button className="btn-remove" onClick={removeApiKey}>
                    Remove Key
                  </button>
                )}
              </div>
            </div>

            {saveMessage && (
              <div className={`save-message ${saveMessage.includes('success') ? 'success' : 'error'}`}>
                {saveMessage}
              </div>
            )}

            {savedApiKey && (
              <div className="api-status">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                <span>API key is configured</span>
              </div>
            )}

            <button className="btn-back" onClick={() => setShowSettings(false)}>
              ← Back to Summaries
            </button>
          </div>
        ) : summaries.length === 0 ? (
          <div className="empty-state">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="#d1d5db" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 17L12 22L22 17" stroke="#d1d5db" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 12L12 17L22 12" stroke="#d1d5db" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <h3>No saved summaries yet</h3>
            <p>Click the Explainx button on any webpage to create your first AI-powered summary</p>
            {!savedApiKey && (
              <button className="setup-btn" onClick={() => setShowSettings(true)}>
                Setup API Key
              </button>
            )}
          </div>
        ) : (
          <div className="summaries-list">
            {summaries.map((summary) => (
              <div 
                key={summary.id} 
                className={`summary-card ${selectedSummary?.id === summary.id ? 'selected' : ''}`}
                onClick={() => setSelectedSummary(selectedSummary?.id === summary.id ? null : summary)}
              >
                <div className="summary-header">
                  <div className="summary-title">{summary.title || 'Untitled'}</div>
                  <button 
                    className="delete-btn" 
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSummary(summary.id);
                    }}
                  >
                    ×
                  </button>
                </div>
                <div className="summary-meta">
                  <span className="summary-time">{formatDate(summary.timestamp)}</span>
                  <span className="summary-url">{new URL(summary.url).hostname}</span>
                </div>
                {selectedSummary?.id === summary.id && (
                  <div className="summary-text">
                    {summary.text}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Popup;
