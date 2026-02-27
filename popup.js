const apiKeyInput  = document.getElementById('apiKey');
const saveKeyBtn   = document.getElementById('saveKey');
const scanBtn      = document.getElementById('scanBtn');
const scanBtnText  = document.getElementById('scanBtnText');
const clearBtn     = document.getElementById('clearBtn');
const statusLoad   = document.getElementById('statusLoading');
const statusErr    = document.getElementById('statusError');
const statusOk     = document.getElementById('statusSuccess');
const totalRow     = document.getElementById('totalRow');
const totalNum     = document.getElementById('totalNum');
const resultsChart = document.getElementById('resultsChart');

document.addEventListener('DOMContentLoaded', () => {
  chrome.storage.sync.get('groqApiKey', ({ groqApiKey }) => {
    if (groqApiKey) {
      apiKeyInput.value = groqApiKey;
      saveKeyBtn.textContent = '✓';
      saveKeyBtn.classList.add('saved');
    }
  });
});

saveKeyBtn.addEventListener('click', async () => {
  const key = apiKeyInput.value.trim();
  if (!key) {
    statusErr.style.display = 'flex';
    statusErr.textContent = 'Enter an API key first.';
    return;
  }
  
  try {
    await chrome.storage.sync.set({ groqApiKey: key });
    saveKeyBtn.textContent = '✓';
    saveKeyBtn.classList.add('saved');
    statusErr.style.display = 'none';
    setTimeout(() => { 
      saveKeyBtn.textContent = 'Save'; 
      saveKeyBtn.classList.remove('saved'); 
    }, 2000);
  } catch (err) {
    statusErr.style.display = 'flex';
    statusErr.textContent = 'Failed to save key: ' + err.message;
  }
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'ANALYSIS_DONE') {
    setLoading(false);
    scanBtn.disabled = false;
    scanBtnText.textContent = 'Scan this page';

    const { high, med, low, total } = msg.counts;
    if (total === 0) {
      showOk('No fallacies found — clean logic.');
    } else {
      showOk(`Found ${total} — see sidebar`);
      clearBtn.style.display = 'block';
      showBars(high, med, low, total);
    }
  }
  if (msg.type === 'ANALYSIS_ERROR') {
    setLoading(false);
    scanBtn.disabled = false;
    scanBtnText.textContent = 'Scan this page';
    showErr(msg.error);
  }
});

scanBtn.addEventListener('click', async () => {
  const key = apiKeyInput.value.trim();
  if (!key) { showErr('Enter your Groq API key first.'); return; }

  await chrome.storage.sync.set({ groqApiKey: key });
  saveKeyBtn.textContent = '✓';
  saveKeyBtn.classList.add('saved');

  hideAll();
  resetBars();
  scanBtn.disabled = true;
  scanBtnText.textContent = 'Scanning...';
  clearBtn.style.display = 'none';
  setLoading(true);

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.tabs.sendMessage(tab.id, { type: 'START_ANALYSIS' }, (res) => {
    if (chrome.runtime.lastError) {
      setLoading(false);
      scanBtn.disabled = false;
      scanBtnText.textContent = 'Scan this page';
      showErr('Cannot reach page — try refreshing.');
    }
  });

  setTimeout(() => { scanBtn.disabled = false; scanBtnText.textContent = 'Scan this page'; }, 90000);
});

clearBtn.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.tabs.sendMessage(tab.id, { type: 'CLEAR_HIGHLIGHTS' });
  clearBtn.style.display = 'none';
  hideAll();
  resetBars();
  scanBtn.disabled = false;
  scanBtnText.textContent = 'Scan this page';
});

function setLoading(on) {
  statusLoad.style.display = on ? 'flex' : 'none';
}

function showErr(msg) {
  statusErr.style.display = 'flex';
  statusErr.textContent = msg;
  statusOk.style.display = 'none';
}

function showOk(msg) {
  statusOk.style.display = 'flex';
  statusOk.textContent = msg;
  statusErr.style.display = 'none';
}

function hideAll() {
  statusLoad.style.display = 'none';
  statusErr.style.display = 'none';
  statusOk.style.display = 'none';
  totalRow.classList.remove('visible');
  resultsChart.classList.remove('visible');
}

function showBars(high, med, low, total) {
  totalNum.textContent = total;
  totalRow.classList.add('visible');
  resultsChart.classList.add('visible');

  document.getElementById('numHigh').textContent = high;
  document.getElementById('numMed').textContent  = med;
  document.getElementById('numLow').textContent  = low;

  const max = Math.max(high, med, low, 1);
  setTimeout(() => {
    document.getElementById('barHigh').style.width = (high / max * 100) + '%';
    document.getElementById('barMed').style.width  = (med  / max * 100) + '%';
    document.getElementById('barLow').style.width  = (low  / max * 100) + '%';
  }, 50);
}

function resetBars() {
  ['barHigh','barMed','barLow'].forEach(id => document.getElementById(id).style.width = '0%');
  ['numHigh','numMed','numLow'].forEach(id => document.getElementById(id).textContent = '0');
  totalRow.classList.remove('visible');
  resultsChart.classList.remove('visible');
}