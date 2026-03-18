const btn = document.getElementById('notifyBtn');
const msg = document.getElementById('notifyMsg');

btn.addEventListener('click', () => {
  const now = new Date().toLocaleString('de-DE');
  msg.textContent = `✅ Du bist für die Beta vorgemerkt (${now}).`; 
});
