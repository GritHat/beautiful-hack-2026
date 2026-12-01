document.getElementById('h').focus(); document.getElementById('back').onclick = () => history.length > 2 ? history.go(-2) : window.close();

document.getElementById('listen').onclick = () => { if (!('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(document.querySelector('.fs-box').innerText.replace(/[🛡️⚠️←🔊]/gu, '')); u.lang = 'it-IT'; speechSynthesis.speak(u); };
