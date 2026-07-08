// ============================================================
// PWA: service worker registration + "Install app" button
// ============================================================

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch((err) => console.warn('SW registration failed', err));
  });
}

let deferredInstallPrompt = null;
const installBtn = document.getElementById('install-btn');

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  installBtn.classList.add('show');
});

window.addEventListener('appinstalled', () => {
  installBtn.classList.remove('show');
  deferredInstallPrompt = null;
});

const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

if (isIos && !isStandalone) {
  installBtn.classList.add('show');
}

installBtn.addEventListener('click', async () => {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    installBtn.classList.remove('show');
    return;
  }
  if (isIos) {
    toast('On iPhone/iPad: tap the Share icon, then "Add to Home Screen".', 'success');
  } else {
    toast('Open your browser menu and choose "Install app" or "Add to Home screen".', 'success');
  }
});
