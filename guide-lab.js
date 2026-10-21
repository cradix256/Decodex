'use strict';
// Experiments run only when explicitly requested; fixed fixtures never contain user data.
for (const lab of document.querySelectorAll('[data-guide-lab]')) {
  const button = lab.querySelector('button'), status = lab.querySelector('[role="status"]');
  button.hidden = false;
  button.addEventListener('click', async () => {
    button.disabled = true;
    status.textContent = lab.dataset.running;
    try {
      const results = await globalThis.decodexGuideCases.run(lab.dataset.guideLab);
      for (const result of results) {
        const cell = lab.querySelector(`[data-case="${result.id}"]`);
        cell.textContent = (result.pass ? lab.dataset.pass : lab.dataset.fail) + ': ' + (result.actual === 'error' ? lab.dataset.rejected : result.actual);
      }
      status.textContent = results.every(r => r.pass) ? `${lab.dataset.pass}: ${results.length}/${results.length}` : lab.dataset.fail;
    } catch { status.textContent = lab.dataset.fail; }
    finally { button.disabled = false; }
  });
}
