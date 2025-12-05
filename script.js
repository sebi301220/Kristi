// Tap to Speak — Assistive PWA Logic
(function(){
  const outputBar = document.getElementById('outputBar');
  const voiceSelect = document.getElementById('voiceSelect');
  const caregiverPhoneInput = document.getElementById('caregiverPhone');

  // Restore persisted settings
  const settings = {
    bigText: JSON.parse(localStorage.getItem('bigText')||'false'),
    highContrast: JSON.parse(localStorage.getItem('highContrast')||'false'),
    phone: localStorage.getItem('caregiverPhone')||'',
    voiceName: localStorage.getItem('voiceName')||''
  };
  document.getElementById('toggleBigText').checked = settings.bigText;
  document.getElementById('toggleHighContrast').checked = settings.highContrast;
  caregiverPhoneInput.value = settings.phone;
  if (settings.bigText) document.body.classList.add('big-text');
  if (settings.highContrast) document.body.classList.add('high-contrast');

  // Service worker registration
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./service-worker.js');
    });
  }

  // Voices
  let voices = [];
  function populateVoices(){
    voices = speechSynthesis.getVoices();
    voiceSelect.innerHTML = '';
    voices.forEach(v => {
      const opt = document.createElement('option');
      opt.value = v.name; opt.textContent = `${v.name} (${v.lang})`;
      voiceSelect.appendChild(opt);
    });
    if (settings.voiceName) {
      voiceSelect.value = settings.voiceName;
    } else {
      // try to pick an English voice by default
      const preferred = voices.find(v => /en-US|en_GB|English/i.test(v.lang)) || voices[0];
      if (preferred) voiceSelect.value = preferred.name;
    }
    localStorage.setItem('voiceName', voiceSelect.value);
  }
  speechSynthesis.onvoiceschanged = populateVoices;
  if (speechSynthesis.getVoices().length) populateVoices();

  // Audio cue (short beep)
  function beep(duration=120, frequency=880, volume=0.2){
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gainNode.gain.value = volume;
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      oscillator.start();
      setTimeout(() => { oscillator.stop(); ctx.close(); }, duration);
    } catch(e) { /* ignore */ }
  }

  function vibrate(pattern=[30]){
    if (navigator.vibrate) navigator.vibrate(pattern);
  }

  // Speak helper
  function speak(text){
    outputBar.textContent = text;
    logTap(text);
    beep();
    vibrate([20]);
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(text);
      const chosen = voices.find(v => v.name === voiceSelect.value);
      if (chosen) u.voice = chosen;
      u.rate = 1; u.pitch = 1; u.volume = 1;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    }
  }

  // Tiles click
  document.querySelectorAll('.tile').forEach(btn => {
    btn.addEventListener('click', () => {
      const phrase = btn.getAttribute('data-phrase');
      speak(phrase);
      if (btn.id === 'tile-panic') {
        // stronger haptic
        vibrate([50, 30, 50, 30, 100]);
        // initiate phone call if set
        const phone = localStorage.getItem('caregiverPhone');
        if (phone) {
          const tel = `tel:${phone.replace(/[^+\d]/g,'')}`;
          // Use an anchor to respect popup blockers
          const a = document.createElement('a');
          a.href = tel; a.style.display='none'; document.body.appendChild(a); a.click(); document.body.removeChild(a);
        }
      }
    }, {passive:true});
  });

  // Output bar long-press opens settings as an alternative
  (function(){
    let t; let pressed=false;
    outputBar.addEventListener('touchstart', () => { pressed=true; t=setTimeout(openSettings, 900); }, {passive:true});
    outputBar.addEventListener('touchend', () => { pressed=false; clearTimeout(t); }, {passive:true});
    outputBar.addEventListener('mousedown', () => { t=setTimeout(openSettings, 900); });
    outputBar.addEventListener('mouseup', () => { clearTimeout(t); });
  })();

  // Accessibility toggles
  document.getElementById('toggleBigText').addEventListener('change', (e)=>{
    document.body.classList.toggle('big-text', e.target.checked);
    localStorage.setItem('bigText', JSON.stringify(e.target.checked));
  });
  document.getElementById('toggleHighContrast').addEventListener('change', (e)=>{
    document.body.classList.toggle('high-contrast', e.target.checked);
    localStorage.setItem('highContrast', JSON.stringify(e.target.checked));
  });
  document.getElementById('toggleFullscreen').addEventListener('click', ()=>{
    const el = document.documentElement;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  });

  // Settings modal
  const modal = document.getElementById('settingsModal');
  const openSettings = ()=>{ modal.classList.add('open'); modal.setAttribute('aria-hidden','false'); };
  const closeSettings = ()=>{ modal.classList.remove('open'); modal.setAttribute('aria-hidden','true'); };
  document.getElementById('settingsBtn').addEventListener('click', openSettings);
  document.getElementById('closeSettings').addEventListener('click', closeSettings);

  document.getElementById('saveSettings').addEventListener('click', ()=>{
    const phone = caregiverPhoneInput.value.trim();
    localStorage.setItem('caregiverPhone', phone);
    localStorage.setItem('voiceName', voiceSelect.value);
    beep(80, 1200);
    closeSettings();
  });

  document.getElementById('testCall').addEventListener('click', ()=>{
    const phone = caregiverPhoneInput.value.trim();
    if (phone) {
      const tel = `tel:${phone.replace(/[^+\d]/g,'')}`;
      const a = document.createElement('a'); a.href = tel; a.style.display='none'; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    }
  });

  voiceSelect.addEventListener('change', ()=>{
    localStorage.setItem('voiceName', voiceSelect.value);
    beep(60, 1000);
  });

  // Caregiver logging
  function getLogs(){
    try { return JSON.parse(localStorage.getItem('tapLogs')||'[]'); } catch { return []; }
  }
  function setLogs(arr){ localStorage.setItem('tapLogs', JSON.stringify(arr)); }
  function logTap(phrase){
    const now = new Date().toISOString();
    const logs = getLogs();
    logs.push({time: now, phrase});
    // keep last 500
    if (logs.length > 500) logs.splice(0, logs.length-500);
    setLogs(logs);
  }

  function exportCSV(){
    const rows = [['time_iso', 'phrase']];
    getLogs().forEach(l => rows.push([l.time, l.phrase]));
    const csv = rows.map(r => r.map(v => '"'+String(v).replace('"','""')+'"').join(',')).join('\n');
    const blob = new Blob([csv], {type: 'text/csv'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'tap-log.csv'; a.click();
    URL.revokeObjectURL(url);
  }

  document.getElementById('exportLog').addEventListener('click', exportCSV);
  document.getElementById('clearLog').addEventListener('click', ()=>{ setLogs([]); beep(80, 800); });
})();
