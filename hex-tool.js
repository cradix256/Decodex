'use strict';
(() => {
  if (document.body.dataset.tool !== 'hex-base64') return;
  const isKo = document.body.dataset.lang === 'ko';

  const hexInput = document.getElementById('hex-input');
  const b64Input = document.getElementById('b64-input');
  const hexSpaces = document.getElementById('hex-spaces');
  const hexUpper = document.getElementById('hex-upper');
  const b64UrlSafe = document.getElementById('b64-urlsafe');
  const status = document.getElementById('tool-status');
  const meta = document.getElementById('hex-meta');
  const utf8Preview = document.getElementById('hex-utf8-preview');
  const sampleBtn = document.getElementById('hex-sample-btn');
  const clearBtn = document.getElementById('hex-clear-btn');
  const copyHexBtn = document.getElementById('copy-hex-btn');
  const copyB64Btn = document.getElementById('copy-b64-btn');
  let lastSource = 'hex';

  const bytesToHex = bytes => {
    const parts = Array.from(bytes, b => b.toString(16).padStart(2, '0'));
    const joined = hexSpaces.checked ? parts.join(' ') : parts.join('');
    return hexUpper.checked ? joined.toUpperCase() : joined;
  };

  const bytesToBase64 = bytes => {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    let out = btoa(bin);
    if (b64UrlSafe.checked) out = out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return out;
  };

  const updateMeta = bytes => {
    if (!bytes) {
      meta.innerHTML = '';
      utf8Preview.textContent = '';
      utf8Preview.hidden = true;
      return;
    }
    meta.innerHTML = `<span class="tool-badge ok">${bytes.length} ${isKo ? '바이트' : 'bytes'}</span>`;
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      const printable = !/[\x00-\x08\x0E-\x1F]/.test(text);
      if (printable && text.length > 0 && text.length <= 500) {
        utf8Preview.textContent = `UTF-8: ${text}`;
        utf8Preview.hidden = false;
      } else {
        utf8Preview.hidden = true;
      }
    } catch {
      utf8Preview.hidden = true;
    }
  };

  const fromHex = () => {
    lastSource = 'hex';
    const raw = hexInput.value.trim();
    if (!raw) {
      b64Input.value = '';
      copyHexBtn.disabled = true;
      copyB64Btn.disabled = true;
      updateMeta(null);
      status.textContent = '';
      status.className = 'tool-status';
      return;
    }
    const cleaned = raw.replace(/0x/gi, '').replace(/[\s:,_-]+/g, '');
    if (cleaned.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(cleaned)) {
      b64Input.value = '';
      copyB64Btn.disabled = true;
      updateMeta(null);
      status.textContent = isKo
        ? '유효한 16진수(Hex)가 아닙니다. 0-9, A-F 문자 짝수 자리(2자리 = 1바이트)로 입력하세요.'
        : 'Invalid Hex input. Enter an even number of hexadecimal digits (0-9, A-F; 2 digits per byte).';
      status.className = 'tool-status error';
      return;
    }
    const bytes = new Uint8Array(cleaned.length / 2);
    for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
    b64Input.value = bytesToBase64(bytes);
    copyHexBtn.disabled = false;
    copyB64Btn.disabled = false;
    updateMeta(bytes);
    status.textContent = isKo
      ? `Hex → Base64 변환 완료 (${bytes.length}바이트)`
      : `Converted Hex → Base64 (${bytes.length} bytes)`;
    status.className = 'tool-status';
  };

  const fromBase64 = () => {
    lastSource = 'b64';
    const raw = b64Input.value.trim();
    if (!raw) {
      hexInput.value = '';
      copyHexBtn.disabled = true;
      copyB64Btn.disabled = true;
      updateMeta(null);
      status.textContent = '';
      status.className = 'tool-status';
      return;
    }
    let cleaned = raw.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    if (cleaned.length % 4 === 1 || !/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) {
      hexInput.value = '';
      copyHexBtn.disabled = true;
      updateMeta(null);
      status.textContent = isKo
        ? '유효한 Base64 / Base64URL 문자열이 아닙니다.'
        : 'Invalid Base64 / Base64URL string.';
      status.className = 'tool-status error';
      return;
    }
    while (cleaned.length % 4 !== 0) cleaned += '=';
    try {
      const bin = atob(cleaned);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      hexInput.value = bytesToHex(bytes);
      copyHexBtn.disabled = false;
      copyB64Btn.disabled = false;
      updateMeta(bytes);
      status.textContent = isKo
        ? `Base64 → Hex 변환 완료 (${bytes.length}바이트)`
        : `Converted Base64 → Hex (${bytes.length} bytes)`;
      status.className = 'tool-status';
    } catch {
      hexInput.value = '';
      copyHexBtn.disabled = true;
      updateMeta(null);
      status.textContent = isKo ? 'Base64 디코딩에 실패했습니다.' : 'Failed to decode Base64.';
      status.className = 'tool-status error';
    }
  };

  const reformat = () => {
    if (lastSource === 'hex') fromHex();
    else fromBase64();
  };

  hexInput.addEventListener('input', fromHex);
  b64Input.addEventListener('input', fromBase64);
  hexSpaces.addEventListener('change', () => { if (b64Input.value) fromBase64(); });
  hexUpper.addEventListener('change', () => { if (b64Input.value) fromBase64(); });
  b64UrlSafe.addEventListener('change', () => { if (hexInput.value) fromHex(); });

  sampleBtn.addEventListener('click', () => {
    hexInput.value = '89 50 4E 47 0D 0A 1A 0A';
    fromHex();
  });
  clearBtn.addEventListener('click', () => {
    hexInput.value = '';
    b64Input.value = '';
    fromHex();
    hexInput.focus();
  });

  const bindCopy = (btn, el) => {
    btn.addEventListener('click', async () => {
      if (!el.value) return;
      const orig = btn.textContent;
      try {
        await navigator.clipboard.writeText(el.value);
        btn.textContent = isKo ? '복사됨' : 'Copied';
        setTimeout(() => { btn.textContent = orig; }, 1400);
      } catch {
        btn.textContent = isKo ? '복사 실패' : 'Copy failed';
        setTimeout(() => { btn.textContent = orig; }, 1400);
      }
    });
  };
  bindCopy(copyHexBtn, hexInput);
  bindCopy(copyB64Btn, b64Input);
})();
