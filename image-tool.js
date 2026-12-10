'use strict';
(() => {
  const mode = document.body.dataset.tool;
  if (mode !== 'base64-to-image' && mode !== 'image-to-base64') return;
  const isKo = document.body.dataset.lang === 'ko';
  const SAMPLE_PNG_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAALUlEQVR4nGNgYGBg+M/AwMDAwMDIwMDAwMDAQCYm0QYGJgYGBgYGBgYGBgYAALsBAf9n7m9OAAAAAElFTkSuQmCC';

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

  const formatBytes = bytes => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const detectImageMime = bytes => {
    if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) return ['image/png', 'png'];
    if (bytes.length >= 3 && bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) return ['image/jpeg', 'jpg'];
    if (bytes.length >= 6 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return ['image/gif', 'gif'];
    if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return ['image/webp', 'webp'];
    if (bytes.length >= 2 && bytes[0] === 0x42 && bytes[1] === 0x4D) return ['image/bmp', 'bmp'];
    if (bytes.length >= 4 && bytes[0] === 0x00 && bytes[1] === 0x00 && bytes[2] === 0x01 && bytes[3] === 0x00) return ['image/x-icon', 'ico'];
    if (bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70 && bytes[8] === 0x61 && bytes[9] === 0x76 && bytes[10] === 0x69 && bytes[11] === 0x66) return ['image/avif', 'avif'];
    const head = new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(0, 256)).trimStart();
    if (head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'))) return ['image/svg+xml', 'svg'];
    return null;
  };

  const extFromMime = mime => ({
    'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp',
    'image/bmp': 'bmp', 'image/x-icon': 'ico', 'image/avif': 'avif', 'image/svg+xml': 'svg',
  }[mime] || 'png');

  if (mode === 'base64-to-image') {
    const input = document.getElementById('b64-image-input');
    const preview = document.getElementById('image-preview');
    const empty = document.getElementById('image-preview-empty');
    const meta = document.getElementById('image-meta');
    const status = document.getElementById('tool-status');
    const downloadBtn = document.getElementById('download-image-btn');
    const sampleBtn = document.getElementById('sample-image-btn');
    const clearBtn = document.getElementById('clear-image-btn');
    let currentUrl = null;

    const reset = () => {
      if (currentUrl) { URL.revokeObjectURL(currentUrl); currentUrl = null; }
      preview.hidden = true;
      preview.removeAttribute('src');
      empty.hidden = false;
      meta.innerHTML = '';
      downloadBtn.hidden = true;
      downloadBtn.removeAttribute('href');
    };

    const decode = () => {
      const raw = input.value.trim();
      if (!raw) {
        reset();
        status.textContent = '';
        status.className = 'tool-status';
        return;
      }
      let declaredMime = null;
      let cleaned = raw.replace(/^["']|["']$/g, '').trim();
      const dataUrlMatch = cleaned.match(/^data:([^;,]+);base64,(.*)$/is);
      if (dataUrlMatch) {
        declaredMime = dataUrlMatch[1].toLowerCase().trim();
        cleaned = dataUrlMatch[2];
      }
      cleaned = cleaned.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
      if (cleaned.length % 4 === 1 || !/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) {
        reset();
        status.textContent = isKo
          ? '유효한 Base64 이미지 문자열이 아닙니다. 중간 공백 외의 잘못된 문자나 잘린 문자열인지 확인하세요.'
          : 'Invalid Base64 image string. Check for unexpected characters or truncated data.';
        status.className = 'tool-status error';
        return;
      }
      while (cleaned.length % 4 !== 0) cleaned += '=';
      let bytes;
      try {
        const binary = atob(cleaned);
        bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      } catch {
        reset();
        status.textContent = isKo ? 'Base64 디코딩에 실패했습니다.' : 'Failed to decode Base64 data.';
        status.className = 'tool-status error';
        return;
      }
      const detected = detectImageMime(bytes);
      const mime = detected ? detected[0] : (declaredMime && declaredMime.startsWith('image/') ? declaredMime : null);
      if (!mime) {
        reset();
        status.textContent = isKo
          ? 'Base64는 복원되었지만 PNG·JPEG·GIF·WebP·SVG 같은 이미지 시그니처가 감지되지 않았습니다.'
          : 'Base64 decoded, but no supported image signature (PNG, JPEG, GIF, WebP, SVG) was detected.';
        status.className = 'tool-status error';
        return;
      }
      const ext = detected ? detected[1] : extFromMime(mime);
      if (currentUrl) URL.revokeObjectURL(currentUrl);
      const blob = new Blob([bytes], { type: mime });
      currentUrl = URL.createObjectURL(blob);
      preview.onload = () => {
        const dims = preview.naturalWidth && preview.naturalHeight ? `${preview.naturalWidth} × ${preview.naturalHeight} px` : '';
        meta.innerHTML = [
          `<span class="tool-badge ok">${mime}</span>`,
          dims ? `<span class="tool-badge">${dims}</span>` : '',
          `<span class="tool-badge">${formatBytes(bytes.length)}</span>`,
        ].join('');
      };
      preview.onerror = () => {
        status.textContent = isKo
          ? '이미지 시그니처는 감지되었지만 브라우저에서 렌더링할 수 없는 손상된 이미지입니다.'
          : 'Image header detected, but the browser could not render this image.';
        status.className = 'tool-status error';
      };
      preview.src = currentUrl;
      preview.hidden = false;
      empty.hidden = true;
      downloadBtn.href = currentUrl;
      downloadBtn.download = `decoded-image.${ext}`;
      downloadBtn.hidden = false;
      status.textContent = isKo
        ? `이미지 복원 완료 (${mime}, ${formatBytes(bytes.length)})`
        : `Image restored (${mime}, ${formatBytes(bytes.length)})`;
      status.className = 'tool-status';
    };

    input.addEventListener('input', decode);
    sampleBtn.addEventListener('click', () => { input.value = SAMPLE_PNG_BASE64; decode(); });
    clearBtn.addEventListener('click', () => { input.value = ''; decode(); input.focus(); });
    return;
  }

  // Image to Base64
  const fileInput = document.getElementById('img-file-input');
  const dropzone = document.getElementById('img-dropzone');
  const preview = document.getElementById('img-upload-preview');
  const empty = document.getElementById('img-upload-empty');
  const meta = document.getElementById('img-upload-meta');
  const status = document.getElementById('tool-status');
  const outRaw = document.getElementById('out-raw-base64');
  const outDataUrl = document.getElementById('out-data-url');
  const outHtml = document.getElementById('out-html-tag');
  const outCss = document.getElementById('out-css-bg');
  const MAX_BYTES = 25 * 1024 * 1024;
  let currentUrl = null;

  const setOutputs = (raw, dataUrl, html, css) => {
    outRaw.value = raw;
    outDataUrl.value = dataUrl;
    outHtml.value = html;
    outCss.value = css;
    document.querySelectorAll('[data-copy-target]').forEach(btn => {
      btn.disabled = !raw;
    });
  };

  const handleFile = file => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      status.textContent = isKo ? '이미지 파일(PNG, JPEG, WebP, GIF, SVG 등)을 선택해 주세요.' : 'Please choose an image file (PNG, JPEG, WebP, GIF, SVG, etc.).';
      status.className = 'tool-status error';
      return;
    }
    if (file.size > MAX_BYTES) {
      status.textContent = isKo ? '25 MB 이하의 이미지만 텍스트 출력으로 변환할 수 있습니다. 더 큰 파일은 파일 인코더를 이용하세요.' : 'Images up to 25 MB are supported for inline text output. Use the file encoder for larger files.';
      status.className = 'tool-status error';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const comma = dataUrl.indexOf(',');
      const raw = comma >= 0 ? dataUrl.slice(comma + 1) : '';
      if (currentUrl) URL.revokeObjectURL(currentUrl);
      currentUrl = URL.createObjectURL(file);
      preview.onload = () => {
        const w = preview.naturalWidth;
        const h = preview.naturalHeight;
        const dims = w && h ? `${w} × ${h} px` : '';
        const safeName = file.name.replace(/["<>]/g, '');
        const sizeAttrs = w && h ? ` width="${w}" height="${h}"` : '';
        setOutputs(
          raw,
          dataUrl,
          `<img src="${dataUrl}" alt="${safeName}"${sizeAttrs}>`,
          `background-image: url("${dataUrl}");`
        );
        meta.innerHTML = [
          `<span class="tool-badge ok">${file.type}</span>`,
          dims ? `<span class="tool-badge">${dims}</span>` : '',
          `<span class="tool-badge">${isKo ? '원본' : 'Original'}: ${formatBytes(file.size)}</span>`,
          `<span class="tool-badge">Base64: ${formatBytes(raw.length)}</span>`,
        ].join('');
      };
      preview.src = currentUrl;
      preview.hidden = false;
      empty.hidden = true;
      status.textContent = isKo ? `${file.name} 변환 완료` : `Converted ${file.name}`;
      status.className = 'tool-status';
    };
    reader.readAsDataURL(file);
  };

  fileInput.addEventListener('change', () => handleFile(fileInput.files[0]));
  dropzone.addEventListener('dragover', event => { event.preventDefault(); dropzone.classList.add('dragging'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragging'));
  dropzone.addEventListener('drop', event => {
    event.preventDefault();
    dropzone.classList.remove('dragging');
    handleFile(event.dataTransfer.files[0]);
  });
  document.querySelectorAll('[data-copy-target]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (target) copyText(target.value, btn);
    });
  });
})();
