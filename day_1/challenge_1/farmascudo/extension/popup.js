chrome.runtime.sendMessage({ type: 'stats' }, ({ stats = {}, recent = [], agent = null } = {}) => {
  document.getElementById('s4').textContent = stats.misleading || 0;
  document.getElementById('agent').textContent = agent ? `Servizio di sistema attivo su "${agent.name}" · modalità ${agent.mode}` : 'Servizio di sistema non installato: protezione solo nel browser.';
  document.getElementById('s1').textContent = stats.scanned || 0;
  document.getElementById('s2').textContent = stats.blocked || 0;
  document.getElementById('s3').textContent = stats.warned || 0;
  const list = document.getElementById('list');
  if (!recent.length) { list.innerHTML = '<p class="empty">Nessun problema finora 👍</p>'; return; }
  for (const r of recent.slice(0, 5)) {
    const d = document.createElement('div');
    d.className = 'item ' + r.level;
    d.innerHTML = '<b></b><small></small>';
    d.querySelector('b').textContent = (r.level === 'danger' ? '🛡️ ' : '⚠️ ') + (r.title || r.host);
    d.querySelector('small').textContent = `${r.kind ? r.kind + ' · ' : ''}${r.host} · rischio ${r.score}/100 · ${new Date(r.time).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`;
    list.appendChild(d);
  }
});
