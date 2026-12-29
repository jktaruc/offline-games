// Only the packaged free browser edition loads this file.
window.CityUpdates = (() => {
  let busy = false;
  function connect(save) {
    if (!('serviceWorker' in navigator) || !isSecureContext || location.protocol === 'file:') return;
    const sw = navigator.serviceWorker;
    const button = document.createElement('button');
    button.id = 'install-update'; button.className = 'small'; button.hidden = true;
    const garage = document.getElementById('garage');
    garage.querySelector('h1').after(button);
    let registration, reloaded = false, timer;
    function offer(message) {
      clearTimeout(timer); busy = false; document.body.inert = false;
      button.hidden = false;
      button.textContent = message || T('Update ready · Save and reload', 'May update · I-save at i-reload');
    }
    function check() {
      if (!busy && registration?.waiting && sw.controller) offer();
    }
    sw.addEventListener('controllerchange', () => {
      if (busy && !reloaded) { reloaded = true; clearTimeout(timer); location.reload(); }
    });
    button.onclick = () => {
      if (!registration?.waiting || busy || garage.hidden || !CityBoot.ready || !save()) return;
      const channel = new MessageChannel();
      channel.port1.onmessage = () => offer(T('Close other game tabs, then retry', 'Isara ang ibang tab ng laro at subukang muli'));
      busy = true; document.body.inert = true;
      timer = setTimeout(() => offer(T('Update delayed · Retry', 'Naantala ang update · Subukang muli')), 15000);
      registration.waiting.postMessage({type:'activate-at-garage'}, [channel.port2]);
    };
    sw.register('./sw.js', {scope:'./', updateViaCache:'none'}).then(reg => {
      registration = reg;
      const watch = () => {
        const installing = reg.installing;
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'installed' && sw.controller) offer();
        });
        check();
      };
      reg.addEventListener('updatefound', watch); watch();
      const refresh = () => reg.update().catch(() => {});
      addEventListener('online', refresh);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) { check(); refresh(); } });
      addEventListener('citygarage', () => { check(); refresh(); });
      addEventListener('langchange', check);
    }).catch(() => {
      button.hidden = false; button.disabled = true;
      button.textContent = T('Offline copy unavailable. Reconnect to retry.', 'Walang offline na kopya. Kumonekta ulit.');
    });
  }
  return {connect, get busy() { return busy; }};
})();
