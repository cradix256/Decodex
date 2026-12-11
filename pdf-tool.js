'use strict';
(() => {
  if (document.body.dataset.tool !== 'base64-to-pdf') return;
  const isKo = document.body.dataset.lang === 'ko';
  // Minimal valid single-page PDF ("Decodex PDF sample") generated deterministically.
  const SAMPLE_PDF_TEXT = '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 144]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length 56>>stream\nBT /F1 18 Tf 36 84 Td (Decodex Base64 PDF Sample) Tj ET\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\nxref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000054 00000 n \n0000000105 00000 n \n0000000210 00000 n \n0000000315 00000 n \ntrailer<</Size 6/Root 1 0 R>>\nstartxref\n382\n%%EOF\n';
  const SAMPLE_PDF_BASE64 = btoa(SAMPLE_PDF_TEXT);

  const b64Input = document.getElementById('pdf-b64-input');
  const b64Status = document.getElementById('pdf-decode-status');
  const b64Meta = document.getElementById('pdf-decode-meta');
  const downloadBtn = document.getElementById('pdf-download-btn');
  const openBtn = document.getElementById('pdf-open-btn');
  const previewFrame = document.getElementById('pdf-preview-frame');
  const previewEmpty = document.getElementById('pdf-preview-empty');
  const sampleBtn = document.getElementById('pdf-sample-btn');
  const clearBtn = document.getElementById('pdf-clear-btn');

  const fileInput = document.getElementById('pdf-file-input');
  const dropzone = document.getElementById('pdf-dropzone');
  const encodeStatus = document.getElementById('pdf-encode-status');
  const encodeMeta = document.getElementById('pdf-encode-meta');
  const outRaw = document.getElementById('pdf-out-raw');
  const outDataUrl = document.getElementById('pdf-out-dataurl');
  const MAX_BYTES = 25 * 1024 * 1024;
  let pdfUrl = null;

  const formatBytes = bytes => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const resetDecode = () => {
    if (pdfUrl) { URL.revokeObjectURL(pdfUrl); pdfUrl = null; }
    previewFrame.hidden = true;
    previewFrame.removeAttribute('src');
    previewEmpty.hidden = false;
    downloadBtn.hidden = true;
    openBtn.hidden = true;
    b64Meta.innerHTML = '';
  };

  const decodePdf = () => {
    const raw = b64Input.value.trim();
    if (!raw) {
      resetDecode();
      b64Status.textContent = '';
      b64Status.className = 'tool-status';
      return;
    }
    let cleaned = raw.replace(/^["']|["']$/g, '').trim();
    const match = cleaned.match(/^data:[^;,]+;base64,(.*)$/is);
    if (match) cleaned = match[1];
    cleaned = cleaned.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    if (cleaned.length % 4 === 1 || !/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) {
      resetDecode();
      b64Status.textContent = isKo
        ? '유효한 Base64 문자열이 아닙니다. 공백 외의 잘못된 문자나 잘린 문자열인지 확인하세요.'
        : 'Invalid Base64 string. Check for unexpected characters or truncated data.';
      b64Status.className = 'tool-status error';
      return;
    }
    while (cleaned.length % 4 !== 0) cleaned += '=';
    let bytes;
    try {
      const binary = atob(cleaned);
      bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    } catch {
      resetDecode();
      b64Status.textContent = isKo ? 'Base64 디코딩에 실패했습니다.' : 'Failed to decode Base64 data.';
      b64Status.className = 'tool-status error';
      return;
    }
    const header = new TextDecoder('ascii', { fatal: false }).decode(bytes.subarray(0, 16));
    const pdfMatch = header.match(/^%PDF-(\d+\.\d+)/);
    if (!pdfMatch) {
      resetDecode();
      b64Status.textContent = isKo
        ? 'Base64는 복원되었지만 %PDF- 파일 헤더(JVBERi0)가 감지되지 않았습니다. 다른 파일 형식이면 일반 파일 디코더를 사용하세요.'
        : 'Base64 decoded, but no %PDF- header (JVBERi0) was found. Use the general file decoder for non-PDF files.';
      b64Status.className = 'tool-status error';
      return;
    }
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    pdfUrl = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    previewFrame.src = pdfUrl;
    previewFrame.hidden = false;
    previewEmpty.hidden = true;
    downloadBtn.href = pdfUrl;
    downloadBtn.download = 'decoded-document.pdf';
    downloadBtn.hidden = false;
    openBtn.href = pdfUrl;
    openBtn.hidden = false;
    b64Meta.innerHTML = `<span class="tool-badge ok">PDF ${pdfMatch[1]}</span><span class="tool-badge">${formatBytes(bytes.length)}</span>`;
    b64Status.textContent = isKo
      ? `PDF 복원 완료 (PDF ${pdfMatch[1]}, ${formatBytes(bytes.length)})`
      : `PDF restored (PDF ${pdfMatch[1]}, ${formatBytes(bytes.length)})`;
    b64Status.className = 'tool-status';
  };

  b64Input.addEventListener('input', decodePdf);
  sampleBtn.addEventListener('click', () => { b64Input.value = SAMPLE_PDF_BASE64; decodePdf(); });
  clearBtn.addEventListener('click', () => { b64Input.value = ''; decodePdf(); b64Input.focus(); });

  const handleFile = file => {
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      encodeStatus.textContent = isKo ? 'PDF 파일(.pdf)을 선택해 주세요.' : 'Please choose a PDF file (.pdf).';
      encodeStatus.className = 'tool-status error';
      return;
    }
    if (file.size > MAX_BYTES) {
      encodeStatus.textContent = isKo ? '25 MB 이하의 PDF만 텍스트 출력으로 변환할 수 있습니다. 더 큰 파일은 파일 인코더를 이용하세요.' : 'PDF files up to 25 MB are supported for inline text output. Use the file encoder for larger files.';
      encodeStatus.className = 'tool-status error';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const comma = dataUrl.indexOf(',');
      const raw = comma >= 0 ? dataUrl.slice(comma + 1) : '';
      outRaw.value = raw;
      outDataUrl.value = dataUrl;
      document.querySelectorAll('[data-copy-target]').forEach(btn => { btn.disabled = !raw; });
      encodeMeta.innerHTML = `<span class="tool-badge ok">${file.name.replace(/[<>&"]/g, '')}</span><span class="tool-badge">${isKo ? '원본' : 'Original'}: ${formatBytes(file.size)}</span><span class="tool-badge">Base64: ${formatBytes(raw.length)}</span>`;
      encodeStatus.textContent = isKo ? `${file.name} Base64 변환 완료` : `Converted ${file.name} to Base64`;
      encodeStatus.className = 'tool-status';
    };
    reader.readAsDataURL(file);
  };

  fileInput.addEventListener('change', () => handleFile(fileInput.files[0]));
  dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.classList.add('dragging'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragging'));
  dropzone.addEventListener('drop', e => {
    e.preventDefault();
    dropzone.classList.remove('dragging');
    handleFile(e.dataTransfer.files[0]);
  });

  document.querySelectorAll('[data-copy-target]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target || !target.value) return;
      const orig = btn.textContent;
      try {
        await navigator.clipboard.writeText(target.value);
        btn.textContent = isKo ? '복사됨' : 'Copied';
        setTimeout(() => { btn.textContent = orig; }, 1400);
      } catch {
        btn.textContent = isKo ? '복사 실패' : 'Copy failed';
        setTimeout(() => { btn.textContent = orig; }, 1400);
      }
    });
  });
})();
