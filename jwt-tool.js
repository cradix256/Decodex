'use strict';
(() => {
  if (document.body.dataset.tool !== 'jwt-decoder') return;
  const isKo = document.body.dataset.lang === 'ko';
  const SAMPLE_JWT = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkRlY29kZXggVXNlciIsInJvbGUiOiJkZXZlbG9wZXIiLCJpYXQiOjE3MzU2ODk2MDAsImV4cCI6MTg5MzQ1NjAwMH0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

  const input = document.getElementById('jwt-input');
  const headerOut = document.getElementById('jwt-header-out');
  const payloadOut = document.getElementById('jwt-payload-out');
  const sigOut = document.getElementById('jwt-signature-out');
  const badges = document.getElementById('jwt-badges');
  const claimsTable = document.getElementById('jwt-claims-table');
  const status = document.getElementById('tool-status');
  const sampleBtn = document.getElementById('jwt-sample-btn');
  const clearBtn = document.getElementById('jwt-clear-btn');

  const copyText = async (text, button) => {
    if (!text) return;
    const original = button.textContent;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = isKo ? '복사됨' : 'Copied';
      setTimeout(() => { button.textContent = original; }, 1400);
    } catch {
      button.textContent = isKo ? '복사 실패' : 'Copy failed';
      setTimeout(() => { button.textContent = original; }, 1400);
    }
  };

  const decodeBase64Url = segment => {
    let normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    if (normalized.length % 4 === 1 || !/^[A-Za-z0-9+/]*={0,2}$/.test(normalized)) {
      throw new Error('Invalid Base64URL segment');
    }
    while (normalized.length % 4 !== 0) normalized += '=';
    const binary = atob(normalized);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  };

  const formatTimestamp = sec => {
    if (typeof sec !== 'number' || !Number.isFinite(sec)) return null;
    const date = new Date(sec * 1000);
    if (Number.isNaN(date.getTime())) return null;
    return `${date.toISOString()} (${date.toLocaleString(isKo ? 'ko-KR' : 'en-US')})`;
  };

  const escapeHtml = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

  const clearOutputs = () => {
    headerOut.textContent = '{}';
    payloadOut.textContent = '{}';
    sigOut.textContent = '';
    badges.innerHTML = '';
    claimsTable.innerHTML = '';
    claimsTable.hidden = true;
    document.querySelectorAll('[data-copy-pre]').forEach(btn => { btn.disabled = true; });
  };

  const decode = () => {
    const raw = input.value.trim().replace(/^Bearer\s+/i, '');
    if (!raw) {
      clearOutputs();
      status.textContent = '';
      status.className = 'tool-status';
      return;
    }
    const parts = raw.split('.');
    if (parts.length !== 3) {
      clearOutputs();
      status.textContent = isKo
        ? `JWT는 점(.)으로 구분된 3개 영역(Header.Payload.Signature)이어야 합니다. 현재 ${parts.length}개 영역이 입력되었습니다.`
        : `A JWT must have 3 dot-separated parts (Header.Payload.Signature). Found ${parts.length}.`;
      status.className = 'tool-status error';
      return;
    }
    try {
      const headerJson = JSON.parse(decodeBase64Url(parts[0]));
      const payloadJson = JSON.parse(decodeBase64Url(parts[1]));
      headerOut.textContent = JSON.stringify(headerJson, null, 2);
      payloadOut.textContent = JSON.stringify(payloadJson, null, 2);
      sigOut.textContent = parts[2] || (isKo ? '(서명 없음)' : '(empty signature)');

      const badgeList = [];
      if (headerJson.alg) badgeList.push(`<span class="tool-badge">alg: ${escapeHtml(headerJson.alg)}</span>`);
      if (headerJson.typ) badgeList.push(`<span class="tool-badge">typ: ${escapeHtml(headerJson.typ)}</span>`);
      if (typeof payloadJson.exp === 'number') {
        const now = Math.floor(Date.now() / 1000);
        if (payloadJson.exp < now) {
          badgeList.push(`<span class="tool-badge warn">${isKo ? '만료됨 (exp)' : 'Expired (exp)'}</span>`);
        } else {
          badgeList.push(`<span class="tool-badge ok">${isKo ? '유효 기간 내 (exp)' : 'Not expired (exp)'}</span>`);
        }
      }
      badges.innerHTML = badgeList.join('');

      const claimDefs = [
        ['iss', isKo ? '발급자 (iss)' : 'Issuer (iss)'],
        ['sub', isKo ? '주체 (sub)' : 'Subject (sub)'],
        ['aud', isKo ? '대상 (aud)' : 'Audience (aud)'],
        ['iat', isKo ? '발급 시각 (iat)' : 'Issued at (iat)'],
        ['nbf', isKo ? '유효 시작 (nbf)' : 'Not before (nbf)'],
        ['exp', isKo ? '만료 시각 (exp)' : 'Expires at (exp)'],
      ];
      const rows = [];
      for (const [key, label] of claimDefs) {
        if (payloadJson[key] === undefined) continue;
        const val = (key === 'iat' || key === 'nbf' || key === 'exp')
          ? (formatTimestamp(payloadJson[key]) || String(payloadJson[key]))
          : (typeof payloadJson[key] === 'object' ? JSON.stringify(payloadJson[key]) : String(payloadJson[key]));
        rows.push(`<tr><th>${escapeHtml(label)}</th><td><code>${escapeHtml(val)}</code></td></tr>`);
      }
      if (rows.length) {
        claimsTable.innerHTML = `<tbody>${rows.join('')}</tbody>`;
        claimsTable.hidden = false;
      } else {
        claimsTable.hidden = true;
      }

      document.querySelectorAll('[data-copy-pre]').forEach(btn => { btn.disabled = false; });
      status.textContent = isKo
        ? 'JWT Header와 Payload를 브라우저에서 로컬로 디코딩했습니다. (서명 검증은 수행하지 않습니다.)'
        : 'Decoded JWT Header and Payload locally in your browser. (Signature is not verified.)';
      status.className = 'tool-status';
    } catch {
      clearOutputs();
      status.textContent = isKo
        ? 'JWT의 Header 또는 Payload를 Base64URL / JSON으로 해석하지 못했습니다. 토큰이 잘리지 않았는지 확인하세요.'
        : 'Could not decode JWT Header or Payload as Base64URL JSON. Check that the token is not truncated.';
      status.className = 'tool-status error';
    }
  };

  input.addEventListener('input', decode);
  sampleBtn.addEventListener('click', () => { input.value = SAMPLE_JWT; decode(); });
  clearBtn.addEventListener('click', () => { input.value = ''; decode(); input.focus(); });
  document.querySelectorAll('[data-copy-pre]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.copyPre);
      if (target) copyText(target.textContent, btn);
    });
  });
})();
