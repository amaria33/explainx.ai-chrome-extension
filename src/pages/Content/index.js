console.log('Explainx.ai Content Script Loaded');

// Create circular button
function createExplainButton() {
  const button = document.createElement('div');
  button.id = 'explainx-button';
  button.innerHTML = `
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M2 17L12 22L22 17" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M2 12L12 17L22 12" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  `;
  document.body.appendChild(button);

  button.addEventListener('click', () => {
    extractAndShowText();
  });
}

// Extract text from the webpage
function extractPageText() {
  // Get all text content from the page
  const bodyText = document.body.innerText;
  
  // Clean up the text
  const cleanedText = bodyText
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .join('\n');
  
  return cleanedText;
}

// Create and show the modal dialog
function extractAndShowText() {
  const existingModal = document.getElementById('explainx-modal');
  if (existingModal) {
    existingModal.remove();
  }

  const pageText = extractPageText();
  
  const modal = document.createElement('div');
  modal.id = 'explainx-modal';
  modal.innerHTML = `
    <div class="explainx-modal-overlay">
      <div class="explainx-modal-content">
        <div class="explainx-modal-header">
          <h2>AI Summary</h2>
          <button class="explainx-close-btn" id="explainx-close">×</button>
        </div>
        <div class="explainx-modal-body">
          <div class="explainx-loading">
            <div class="explainx-spinner"></div>
            <p>Generating AI summary...</p>
          </div>
          <div class="explainx-text-content" style="display: none;"></div>
          <div class="explainx-error" style="display: none;"></div>
        </div>
        <div class="explainx-modal-footer">
          <button class="explainx-btn explainx-btn-secondary" id="explainx-discard">Discard</button>
          <button class="explainx-btn explainx-btn-secondary" id="explainx-regenerate">Regenerate</button>
          <button class="explainx-btn explainx-btn-primary" id="explainx-save">Save</button>
        </div>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);

  // Start generating summary
  generateAISummary(pageText);

  // Event listeners
  document.getElementById('explainx-close').addEventListener('click', closeModal);
  document.getElementById('explainx-discard').addEventListener('click', closeModal);
  document.getElementById('explainx-regenerate').addEventListener('click', () => {
    closeModal();
    setTimeout(() => extractAndShowText(), 100);
  });
  document.getElementById('explainx-save').addEventListener('click', () => {
    const summaryContent = document.querySelector('.explainx-text-content').textContent;
    if (summaryContent) {
      saveSummary(summaryContent);
    }
  });

  // Close on overlay click
  modal.querySelector('.explainx-modal-overlay').addEventListener('click', (e) => {
    if (e.target.classList.contains('explainx-modal-overlay')) {
      closeModal();
    }
  });
}

// Generate AI summary using OpenAI
function generateAISummary(text) {
  const loadingEl = document.querySelector('.explainx-loading');
  const contentEl = document.querySelector('.explainx-text-content');
  const errorEl = document.querySelector('.explainx-error');

  // Send message to background script
  chrome.runtime.sendMessage(
    { action: 'generateSummary', text: text },
    (response) => {
      if (loadingEl) loadingEl.style.display = 'none';

      if (response && response.success) {
        // Show summary
        if (contentEl) {
          contentEl.textContent = response.summary;
          contentEl.style.display = 'block';
        }
      } else {
        // Show error
        const errorMessage = response?.error || 'Failed to generate summary. Please try again.';
        if (errorEl) {
          errorEl.innerHTML = `
            <div class="error-icon">⚠️</div>
            <p>${errorMessage}</p>
            ${!response?.error?.includes('API key') ? '' : '<button class="explainx-btn explainx-btn-secondary" onclick="chrome.runtime.openOptionsPage ? chrome.runtime.openOptionsPage() : chrome.action.openPopup()">Configure API Key</button>'}
          `;
          errorEl.style.display = 'block';
        }
      }
    }
  );
}

// Close modal
function closeModal() {
  const modal = document.getElementById('explainx-modal');
  if (modal) {
    modal.remove();
  }
}

// Save summary to Chrome storage
function saveSummary(text) {
  const summary = {
    id: Date.now(),
    text: text.trim(),
    url: window.location.href,
    title: document.title,
    timestamp: new Date().toISOString(),
  };

  chrome.storage.local.get(['summaries'], (result) => {
    const summaries = result.summaries || [];
    summaries.unshift(summary);
    
    // Keep only the last 50 summaries
    if (summaries.length > 50) {
      summaries.pop();
    }
    
    chrome.storage.local.set({ summaries }, () => {
      // Show success message
      showNotification('Summary saved successfully!');
      closeModal();
    });
  });
}

// Show notification
function showNotification(message) {
  const notification = document.createElement('div');
  notification.className = 'explainx-notification';
  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.classList.add('show');
  }, 10);

  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

// Initialize when page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', createExplainButton);
} else {
  createExplainButton();
}
