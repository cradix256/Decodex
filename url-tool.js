'use strict';
(() => {
  if (document.body.dataset.tool !== 'url-encoder-decoder') return;
  const isKo = document.body.dataset.lang === 'ko';
  const SAMPLE_DECODE = 'https://decodex.fyi/search?q=%ED%95%9C%EA%B8%80+Base64+%EB%94%94%EC%BD%94%EB%94%A9&tag=utf-8%2Furl';
  const SAMPLE_ENCODE = 'https://decodex.fyi/search?q=한글 Base64 디코딩&tag=utf-8/url';

  const input = document.getElementById('url-input');
  const output = document.getElementById('url-output');
  const modeSelect = document.getElementById('url-mode');
  const scopeSelect = document.getElementById('url-scope');
  const plusSpace = document.getElementById('url-plus-space');
  const status = document.getElementById('tool-status');
  const paramsTable = document.getElementById('url-params-table');
  const sampleBtn = document.getElementById('url-sample-btn');
  const swapBtn = document.getElementById('url-swap-btn');
  const clearBtn = document.getElementById('url-clear-btn');
  const copyBtn = document.getElementById('url-copy-btn');

  const escapeHtml = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

  const renderQueryParams = text => {
    try {
      const qIndex = text.indexOf('?');
      const query = qIndex >= 0 ? text.slice(qIndex + 1).split('#')[0] : (text.includes('=') && !text.includes('\n') ? text : '');
      if (!query) { paramsTable.hidden = true; paramsTable.innerHTML = ''; return; }
      const params = [...new URLSearchParams(query).entries()];
      if (!params.length) { paramsTable.hidden = true; paramsTable.innerHTML = ''; return; }
      paramsTable.innerHTML = `<thead><tr><th>${isKo ? '파라미터' : 'Parameter'}</th><th>${isKo ? '값 (디코딩됨)' : 'Value (decoded)'}</th></tr></thead><tbody>` +
        params.map(([k, v]) => `<tr><th><code>${escapeHtml(k)}</code></th><td><code>${escapeHtml(v)}</code></td></tr>`).join('') +
        '</tbody>';
      paramsTable.hidden = false;
    } catch {
      paramsTable.hidden = true;
      paramsTable.innerHTML = '';
    }
  };

  const convert = () => {
    const raw = input.value;
    const mode = modeSelect.value;
    const scope = scopeSelect.value;
    const usePlus = plusSpace.checked;
    if (!raw) {
      output.value = '';
      copyBtn.disabled = true;
      paramsTable.hidden = true;
      paramsTable.innerHTML = '';
      status.textContent = '';
      status.className = 'tool-status';
      return;
    }
    try {
      let result = '';
      if (mode === 'decode') {
        const prepared = usePlus ? raw.replace(/\+/g, '%20') : raw;
        result = scope === 'uri' ? decodeURI(prepared) : decodeURIComponent(prepared);
        renderQueryParams(raw);
      } else {
        result = scope === 'uri' ? encodeURI(raw) : encodeURIComponent(raw);
        if (usePlus && scope === 'component') result = result.replace(/%20/g, '+');
        renderQueryParams(raw);
      }
      output.value = result;
      copyBtn.disabled = false;
      status.textContent = isKo
        ? `${mode === 'decode' ? 'URL 디코딩' : 'URL 인코딩'} 완료 (${result.length.toLocaleString()}자)`
        : `${mode === 'decode' ? 'URL decoded' : 'URL encoded'} (${result.length.toLocaleString()} chars)`;
      status.className = 'tool-status';
    } catch {
      output.value = '';
      copyBtn.disabled = true;
      status.textContent = isKo
        ? '유효하지 않은 퍼센트(%) 이스케이프 시퀀스가 포함되어 있습니다. 예: %E0처럼 잘린 UTF-8 시퀀스를 확인하세요.'
        : 'Invalid percent-encoding (%) sequence. Check for truncated UTF-8 escapes or a stray % sign.';
      status.className = 'tool-status error';
    }
  };

  input.addEventListener('input', convert);
  modeSelect.addEventListener('change', convert);
  scopeSelect.addEventListener('change', convert);
  plusSpace.addEventListener('change', convert);
  sampleBtn.addEventListener('click', () => {
    input.value = modeSelect.value === 'decode' ? SAMPLE_DECODE : SAMPLE_ENCODE;
    convert();
  });
  swapBtn.addEventListener('click', () => {
    if (!output.value) return;
    input.value = output.value;
    modeSelect.value = modeSelect.value === 'decode' ? 'encode' : 'decode';
    convert();
  });
  clearBtn.addEventListener('click', () => { input.value = ''; convert(); input.focus(); });
  copyBtn.addEventListener('click', async () => {
    if (!output.value) return;
    const orig = copyBtn.textContent;
    try {
      await navigator.clipboard.writeText(output.value);
      copyBtn.textContent = isKo ? '복사됨' : 'Copied';
      setTimeout(() => { copyBtn.textContent = orig; }, 1400);
    } catch {
      copyBtn.textContent = isKo ? '복사 실패' : 'Copy failed';
      setTimeout(() => { copyBtn.textContent = orig; }, 1400);
    }
  });
})();
