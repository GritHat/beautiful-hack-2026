document.getElementById('h').focus(); document.getElementById('back').onclick = () => (history.length > 1 ? history.back() : location.replace('about:blank'));

document.getElementById('listen').onclick = e => { const b = e.currentTarget; fsSay(document.querySelector('.fs-box').innerText.replace(/[🛡️⚠️←🔊]/gu, ''), () => { b.textContent = 'Lettura non disponibile su questo computer'; }); };

/* Lettura ad alta voce: voce del browser se disponibile, altrimenti voce del sistema (servizio di sistema). */
function fsSay(text, onFail) {
  const go = voices => {
    if (voices.length) {
      speechSynthesis.cancel();
      const it = voices.find(v => /^it/i.test(v.lang));
      (String(text).match(/[^.!?;\n]+[.!?;\n]*/g) || [text]).forEach(p => { const u = new SpeechSynthesisUtterance(p.trim()); u.lang = 'it-IT'; if (it) u.voice = it; speechSynthesis.speak(u); });
      return;
    }
    chrome.runtime.sendMessage({ type: 'speak', text }, r => { if (!r || !r.ok) onFail && onFail(); });
  };
  if (!('speechSynthesis' in window)) return go([]);
  const v = speechSynthesis.getVoices();
  if (v.length) return go(v);
  let done = false;
  const fin = () => { if (!done) { done = true; go(speechSynthesis.getVoices()); } };
  speechSynthesis.addEventListener('voiceschanged', fin, { once: true });
  setTimeout(fin, 900);
}
