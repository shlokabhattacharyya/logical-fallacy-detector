let sidebarFrame = null;
let highlightedElements = [];
let currentFallacies = [];

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'START_ANALYSIS') {
    startAnalysis();
    sendResponse({ success: true });
  }
  if (message.type === 'CLEAR_HIGHLIGHTS') {
    clearHighlights();
    closeSidebar();
    sendResponse({ success: true });
  }
  if (message.type === 'GET_STATUS') {
    sendResponse({ hasHighlights: highlightedElements.length > 0 });
  }
});

async function startAnalysis() {
  chrome.runtime.sendMessage({ type: 'ANALYSIS_STARTED' });

  const text = extractText();

  if (!text || text.length < 100) {
    chrome.runtime.sendMessage({ type: 'ANALYSIS_ERROR', error: 'Not enough text found on this page.' });
    return;
  }

  const { groqApiKey } = await chrome.storage.sync.get('groqApiKey');
  if (!groqApiKey) {
    chrome.runtime.sendMessage({ type: 'ANALYSIS_ERROR', error: 'No API key set. Please add your Groq API key in settings.' });
    return;
  }

  chrome.runtime.sendMessage(
    { type: 'ANALYZE_TEXT', text, apiKey: groqApiKey },
    (response) => {
      if (!response.success) {
        chrome.runtime.sendMessage({ type: 'ANALYSIS_ERROR', error: response.error });
        return;
      }

      currentFallacies = response.data;
      chrome.runtime.sendMessage({ type: 'ANALYSIS_DONE', count: currentFallacies.length });

      if (currentFallacies.length > 0) {
        highlightFallacies(currentFallacies);
        openSidebar(currentFallacies);
      } else {
        openSidebar([]);
      }
    }
  );
}

function extractText() {
  const clone = document.body.cloneNode(true);
  ['script', 'style', 'nav', 'footer', 'aside', 'header', '.sidebar', '#sidebar'].forEach(sel => {
    try { clone.querySelectorAll(sel).forEach(el => el.remove()); } catch {}
  });

  if (window.location.hostname.includes('docs.google.com')) {
    const content = document.querySelectorAll('.kix-lineview');
    if (content.length) {
      return Array.from(content).map(el => el.textContent).join(' ');
    }
  }

  return clone.innerText || clone.textContent || '';
}

function highlightFallacies(fallacies) {
  clearHighlights();

  const severityColors = {
    high: { bg: '#ff4d4d33', border: '#ff4d4d', text: '#ff4d4d' },
    medium: { bg: '#ff990033', border: '#ff9900', text: '#ff9900' },
    low: { bg: '#ffdd0033', border: '#ffdd00', text: '#b8860b' }
  };

  fallacies.forEach((fallacy, index) => {
    if (!fallacy.quote) return;
    const colors = severityColors[fallacy.severity] || severityColors.medium;
    highlightTextOnPage(fallacy.quote, fallacy, index, colors);
  });
}

function highlightTextOnPage(quote, fallacy, index, colors) {
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        const tag = parent.tagName?.toLowerCase();
        if (['script', 'style', 'noscript'].includes(tag)) return NodeFilter.FILTER_REJECT;
        if (parent.id === 'fallacy-sidebar-frame') return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );

  const shortQuote = quote.slice(0, 80).trim();
  let found = false;

  while (walker.nextNode()) {
    const node = walker.currentNode;
    const text = node.textContent;
    const idx = text.indexOf(shortQuote);

    if (idx !== -1 && !found) {
      found = true;
      const range = document.createRange();
      range.setStart(node, idx);
      range.setEnd(node, Math.min(idx + quote.length, text.length));

      const highlight = document.createElement('mark');
      highlight.className = 'fallacy-highlight';
      highlight.dataset.fallacyIndex = index;
      highlight.style.cssText = `
        background: ${colors.bg} !important;
        border-bottom: 2px solid ${colors.border} !important;
        border-radius: 2px !important;
        cursor: pointer !important;
        position: relative !important;
      `;

      try {
        range.surroundContents(highlight);
        highlightedElements.push(highlight);

        highlight.addEventListener('click', () => {
          if (sidebarFrame) {
            sidebarFrame.contentWindow.postMessage({
              type: 'SCROLL_TO_FALLACY',
              index
            }, '*');
          }
        });

        const tooltip = document.createElement('div');
        tooltip.className = 'fallacy-tooltip';
        tooltip.innerHTML = `
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.5px;font-family:monospace;color:${colors.text};margin-bottom:5px;font-weight:600;">${fallacy.fallacy}</div>
          <div style="font-size:12.5px;color:#e8e8f0;line-height:1.6;">${fallacy.explanation}</div>
          <div style="margin-top:8px;font-size:10px;font-family:monospace;color:#6b6b8a;padding-top:6px;border-top:1px solid rgba(255,255,255,0.07);">severity: <span style="color:${colors.text}">${fallacy.severity}</span></div>
        `;
        tooltip.style.cssText = `
          opacity: 0;
          pointer-events: none;
          position: absolute;
          bottom: calc(100% + 10px);
          left: 0;
          background: #12121e;
          color: #fff;
          padding: 12px 14px;
          border-radius: 10px;
          font-size: 12px;
          width: 290px;
          z-index: 999999;
          box-shadow: 0 8px 32px rgba(0,0,0,0.6);
          border: 1px solid ${colors.border};
          line-height: 1.5;
          transition: opacity 0.15s ease;
          font-family: 'DM Sans', system-ui, sans-serif;
        `;
        highlight.style.position = 'relative';
        highlight.appendChild(tooltip);

        highlight.addEventListener('mouseenter', () => tooltip.style.opacity = '1');
        highlight.addEventListener('mouseleave', () => tooltip.style.opacity = '0');
      } catch (e) {
      }
      break;
    }
  }
}

function clearHighlights() {
  highlightedElements.forEach(el => {
    const parent = el.parentNode;
    if (parent) {
      while (el.firstChild) parent.insertBefore(el.firstChild, el);
      parent.removeChild(el);
    }
  });
  highlightedElements = [];
  document.querySelectorAll('.fallacy-highlight').forEach(el => {
    const parent = el.parentNode;
    if (parent) {
      while (el.firstChild) parent.insertBefore(el.firstChild, el);
      parent.removeChild(el);
    }
  });
}

function openSidebar(fallacies) {
  closeSidebar();

  sidebarFrame = document.createElement('iframe');
  sidebarFrame.id = 'fallacy-sidebar-frame';
  sidebarFrame.src = chrome.runtime.getURL('sidebar.html');
  sidebarFrame.style.cssText = `
    position: fixed !important;
    top: 0 !important;
    right: 0 !important;
    width: 360px !important;
    height: 100vh !important;
    z-index: 2147483647 !important;
    border: none !important;
    box-shadow: -4px 0 30px rgba(0,0,0,0.3) !important;
  `;

  document.body.appendChild(sidebarFrame);

  document.body.style.marginRight = '360px';
  document.documentElement.style.marginRight = '360px';

  sidebarFrame.onload = () => {
    sidebarFrame.contentWindow.postMessage({
      type: 'LOAD_FALLACIES',
      fallacies
    }, '*');
  };

  window.addEventListener('message', (e) => {
    if (e.data?.type === 'CLOSE_SIDEBAR') {
      closeSidebar();
      clearHighlights();
    }
    if (e.data?.type === 'HIGHLIGHT_FALLACY') {
      const el = document.querySelector(`[data-fallacy-index="${e.data.index}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });
}

function closeSidebar() {
  if (sidebarFrame) {
    sidebarFrame.remove();
    sidebarFrame = null;
  }
  document.body.style.marginRight = '';
  document.documentElement.style.marginRight = '';
}