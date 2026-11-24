'use strict';

(() => {
  const form = document.querySelector('[data-charset-comparison]');
  const { decodexFiles, decodexCharsets } = window;
  if (!form || !decodexFiles || !decodexCharsets) return;

  const maxBytes = 5 * 1024 * 1024;
  const maxEncodedLength = Math.ceil(maxBytes / 3) * 4;
  const input = form.querySelector('#charset-comparison-input');
  const status = form.querySelector('#charset-comparison-status');
  const results = form.querySelector('[data-charset-results]');
  const outputs = Array.from(results.querySelectorAll('[data-charset-output]'), panel => ({
    encoding: panel.dataset.charsetOutput,
    text: panel.querySelector('textarea'),
    error: panel.querySelector('[data-charset-error]'),
  }));

  function clearResults() {
    results.hidden = true;
    input.removeAttribute('aria-invalid');
    status.textContent = '';
    for (const output of outputs) output.text.value = '';
  }

  function rejectInput(message) {
    input.setAttribute('aria-invalid', 'true');
    status.textContent = message;
    input.focus();
  }

  function compare() {
    clearResults();
    const encoded = input.value.replace(/\s/g, '');
    const sizeMessage = '복원 데이터가 5 MiB 이하인 Base64를 입력해 주세요.';
    if (!encoded) return rejectInput('비교할 Base64를 입력해 주세요.');
    if (encoded.length > maxEncodedLength) return rejectInput(sizeMessage);

    let bytes;
    try {
      bytes = decodexFiles.decode(encoded);
    } catch {
      return rejectInput('Base64 형식이 올바르지 않아요. 문자와 끝의 = 기호를 확인해 주세요.');
    }
    if (bytes.length > maxBytes) return rejectInput(sizeMessage);

    let decodedCount = 0;
    for (const output of outputs) {
      output.error.hidden = true;
      output.text.hidden = false;
      try {
        output.text.value = decodexCharsets.decode(bytes, output.encoding);
        decodedCount++;
      } catch {
        output.text.hidden = true;
        output.error.hidden = false;
        output.error.textContent = '이 인코딩으로 읽을 수 없는 바이트가 있어요.';
      }
    }
    results.hidden = false;
    status.textContent = `${outputs.length}개 중 ${decodedCount}개 인코딩으로 읽었어요.`;
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    compare();
  });
  input.addEventListener('input', clearResults);
  for (const button of form.querySelectorAll('[data-charset-example]')) {
    button.addEventListener('click', () => {
      input.value = button.dataset.charsetExample;
      compare();
    });
  }
  form.hidden = false;
})();
