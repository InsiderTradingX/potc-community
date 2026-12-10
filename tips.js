'use strict';
(() => {
  const panel = document.getElementById('planner-tips');
  if (!panel) return;
  const feedback = panel.querySelector('[role="status"]');
  let request = 0;
  panel.addEventListener('toggle', () => {
    if (!panel.open) { ++request; feedback.textContent = ''; }
  });
  for (const button of panel.querySelectorAll('[data-copy-address]')) {
    const address = document.getElementById(button.dataset.copyAddress);
    if (!address) continue;
    const network = button.closest('dd').previousElementSibling.textContent;
    button.hidden = false;
    button.addEventListener('click', async () => {
      const attempt = ++request;
      try {
        await navigator.clipboard.writeText(address.textContent);
        if (attempt === request) feedback.textContent = network + ' address copied.';
      } catch {
        if (attempt !== request) return;
        const selection = window.getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(address);
          selection.removeAllRanges();
          selection.addRange(range);
        }
        feedback.textContent = 'Copy the ' + network + ' address manually using your device’s copy command.';
      }
    });
  }
})();
