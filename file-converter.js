'use strict';
(() => {
  const form = document.getElementById('file-form');
  if (!form) return;
  const labels = window.decodexFileLabels[document.body.dataset.lang] || window.decodexFileLabels.en;
  const encode = document.body.dataset.mode === 'encode';
  const mode = encode ? 'encode' : 'decode';
  const codec = globalThis.decodexFiles;
  const limit = encode ? codec.MAX_BYTES : codec.MAX_UPLOAD;
  const picker = document.getElementById('file-input');
  const zone = document.getElementById('file-dropzone');
  const button = document.getElementById('file-convert-button');
  const cancel = document.getElementById('file-cancel-button');
  const status = document.getElementById('file-status');
  const selection = document.getElementById('file-selection');
  const download = document.getElementById('file-download');
  const warning = document.getElementById('file-safety-warning');
  const activeExtensions = new Set([
    'app', 'apk', 'appimage', 'com', 'deb', 'dll', 'dmg', 'exe', 'jar', 'msi', 'msix', 'pkg', 'rpm', 'scr',
    'bat', 'cjs', 'cmd', 'command', 'hta', 'js', 'jse', 'mjs', 'php', 'ps1', 'psm1', 'py', 'sh', 'vbe', 'vbs', 'wsf',
    'desktop', 'docm', 'dotm', 'htm', 'html', 'lnk', 'mht', 'mhtml', 'ppam', 'pptm', 'reg', 'svg', 'svgz',
    'url', 'webloc', 'xhtml', 'xlam', 'xlsb', 'xlsm'
  ]);
  let file = null;
  let worker = null;
  let resultUrl = null;

  function syncButtons() {
    const working = Boolean(worker);
    const moveFocus = cancel && document.activeElement === (working ? button : cancel);
    button.disabled = working || !file;
    // A cached page can still load this script before receiving the new control.
    if (!cancel) return;
    button.hidden = working;
    cancel.hidden = !working;
    const next = working ? cancel : button;
    if (moveFocus && !next.disabled) next.focus();
  }

  function stopWorker() {
    if (worker) worker.terminate();
    worker = null;
  }

  function setStatus(text, failed = false) {
    if (status.textContent !== text) status.textContent = text;
    status.classList.toggle('error', failed);
  }

  function clearResult() {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultUrl = null;
    download.hidden = true;
    download.removeAttribute('href');
    download.removeAttribute('download');
    if (warning) warning.hidden = true;
    setStatus('');
  }

  function choose(files) {
    stopWorker();
    clearResult();
    const chosen = files.length === 1 ? files[0] : null;
    const oversized = chosen && chosen.size > limit;
    file = oversized ? null : chosen;
    selection.textContent = file ? file.name + ' · ' + (file.size / 1000 / 1000).toFixed(2) + ' MB' : '';
    syncButtons();
    if (!file) setStatus(labels[oversized ? 13 : 12], true);
  }

  picker.addEventListener('change', () => {
    if (picker.files.length) choose(picker.files);
    // The retained File can be retried and reselecting the same path fires change.
    picker.value = '';
  });
  if (!encode) {
    form.addEventListener('decodex:stage-base64', ({ detail }) => {
      if (worker || typeof detail !== 'string' || !detail) return;
      if (detail.length > limit) {
        setStatus(labels[13], true);
        return;
      }
      choose([new File([detail], 'decoded.base64', { type: 'text/plain' })]);
    });
  }
  zone.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      picker.click();
    }
  });
  let depth = 0;
  zone.addEventListener('dragenter', event => {
    event.preventDefault();
    depth++;
    zone.classList.add('dragging');
  });
  zone.addEventListener('dragover', event => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  });
  zone.addEventListener('dragleave', () => {
    if (--depth <= 0) {
      depth = 0;
      zone.classList.remove('dragging');
    }
  });
  zone.addEventListener('drop', event => {
    event.preventDefault();
    depth = 0;
    zone.classList.remove('dragging');
    choose(event.dataTransfer.files);
  });

  cancel?.addEventListener('click', () => {
    if (!worker) return;
    stopWorker();
    clearResult();
    syncButtons();
    setStatus(labels[20]);
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (worker) return;
    if (!file) {
      setStatus(labels[12], true);
      return;
    }
    const source = file;
    clearResult();
    try {
      const job = new Worker('/file-worker.js?v=20261118a');
      worker = job;
      syncButtons();
      setStatus(labels[15]);

      const fail = () => {
        if (worker !== job) return;
        stopWorker();
        syncButtons();
        setStatus(labels[18], true);
      };
      job.onerror = fail;
      job.onmessageerror = fail;
      job.onmessage = ({ data }) => {
        if (worker !== job) return;
        if (data.progress !== undefined) {
          setStatus(labels[15] + ' ' + data.progress + '%');
          return;
        }
        stopWorker();
        syncButtons();
        if (data.error) {
          setStatus(labels[data.error === 'size' ? 13 : data.error === 'invalid' ? 14 : 18], true);
          return;
        }
        try {
          resultUrl = URL.createObjectURL(data.blob);
        } catch {
          setStatus(labels[18], true);
          return;
        }
        download.href = resultUrl;
        // Our encoded filenames retain the original extension. Unknown inputs get .bin.
        if (encode) download.download = source.name + '.base64.txt';
        else if (/\.base64\.txt$/i.test(source.name)) download.download = source.name.replace(/\.base64\.txt$/i, '') || 'decoded.bin';
        else download.download = source.name.replace(/(?:\.base64|\.b64)$/i, '') + '.bin';
        if (warning) {
          const fileName = download.download.replace(/[.\s]+$/, '');
          const dot = fileName.lastIndexOf('.');
          warning.hidden = encode || dot < 0 || !activeExtensions.has(fileName.slice(dot + 1).toLowerCase());
        }
        download.hidden = false;
        setStatus(labels[17]);
        if (typeof trackUsage === 'function') trackUsage('file_' + mode + '_success');
      };
      job.postMessage({ file: source, mode });
    } catch {
      stopWorker();
      syncButtons();
      setStatus(labels[18], true);
    }
  });
  window.addEventListener('pagehide', () => {
    stopWorker();
    clearResult();
    syncButtons();
  });
  const header = document.querySelector('.header');
  const measure = () => document.documentElement.style.setProperty('--site-header-height', header.getBoundingClientRect().height + 'px');
  measure();
  new ResizeObserver(measure).observe(header);
})();
