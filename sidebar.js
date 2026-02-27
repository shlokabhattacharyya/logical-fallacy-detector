const closeBtn    = document.getElementById('closeBtn');
const summary     = document.getElementById('summary');
const emptyState  = document.getElementById('emptyState');
const fallacyList = document.getElementById('fallacyList');
const footer      = document.getElementById('footer');

const EMOJI = {
  'Ad Hominem': '👤', 'Strawman': '🌾', 'False Dichotomy': '⚖️',
  'False Dilemma': '⛓️', 'Slippery Slope': '📉', 'Appeal to Authority': '👑',
  'Appeal to Emotion': '❤️', 'Hasty Generalization': '⚡️', 'Red Herring': '🦐',
  'Circular Reasoning': '🔄', 'Begging the Question': '❓', 'Bandwagon': '🚌',
  'Appeal to Popularity': '🚌', 'Appeal to Nature': '🌿', 'Tu Quoque': '🫵',
  'Whataboutism': '👉', 'False Equivalence': '🚫', 'Loaded Question': '📦',
  'Post Hoc': '⏱️',
};

closeBtn.addEventListener('click', () => {
  window.parent.postMessage({ type: 'CLOSE_SIDEBAR' }, '*');
});

window.addEventListener('message', (e) => {
  if (e.data?.type === 'LOAD_FALLACIES') renderFallacies(e.data.fallacies);
  if (e.data?.type === 'SCROLL_TO_FALLACY') scrollTo(e.data.index);
});

function renderFallacies(fallacies) {
  fallacyList.innerHTML = '';

  if (!fallacies || fallacies.length === 0) {
    emptyState.style.display = 'flex';
    summary.style.display = 'none';
    fallacyList.style.display = 'none';
    footer.style.display = 'none';
    return;
  }

  emptyState.style.display = 'none';
  summary.style.display = 'flex';
  fallacyList.style.display = 'flex';
  footer.style.display = 'flex';

  const counts = { high: 0, medium: 0, low: 0 };
  fallacies.forEach(f => { if (counts[f.severity] !== undefined) counts[f.severity]++; });

  document.getElementById('summaryTotal').textContent = fallacies.length;
  document.getElementById('chipH').textContent = counts.high + ' high';
  document.getElementById('chipM').textContent = counts.medium + ' med';
  document.getElementById('chipL').textContent = counts.low + ' low';

  const order = { high: 0, medium: 1, low: 2 };
  [...fallacies]
    .sort((a, b) => (order[a.severity] ?? 1) - (order[b.severity] ?? 1))
    .forEach((f, i) => {
      const orig = fallacies.indexOf(f);
      fallacyList.appendChild(createCard(f, orig));
    });
}

function createCard(f, index) {
  const sev = f.severity || 'medium';
  const emoji = EMOJI[f.fallacy] || '⚠️';
  const quote = f.quote ? (f.quote.length > 80 ? f.quote.slice(0, 80) + '…' : f.quote) : '';

  const card = document.createElement('div');
  card.className = `card ${sev}`;
  card.id = `card-${index}`;
  
  const quoteHTML = quote ? `
    <div class="card-quote-wrapper">
      <div class="card-quote">"${quote}"</div>
    </div>
  ` : '';

  card.innerHTML = `
    <div class="card-head">
      <div class="card-name"><span class="card-emoji">${emoji}</span>${f.fallacy || 'Unknown'}</div>
      <span class="sev-badge">${sev}</span>
    </div>
    ${quoteHTML}
  `;

  card.addEventListener('click', () => {
    document.querySelectorAll('.card').forEach(c => c.classList.remove('active'));
    card.classList.add('active');
    window.parent.postMessage({ type: 'HIGHLIGHT_FALLACY', index }, '*');
  });

  return card;
}

function scrollTo(index) {
  const card = document.getElementById(`card-${index}`);
  if (card) {
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    card.classList.add('active');
    setTimeout(() => card.classList.remove('active'), 2000);
  }
}