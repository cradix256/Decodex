'use strict';
const input = document.getElementById('userInput');
const output = document.getElementById('result');

// Native textarea dragging changes its inline height. Mirror that height so
// either grip can also shrink the shared row, including stacked mobile panels.
const converterFields = [input, output];
const panelResizeObserver = new MutationObserver(records => {
  const draggedField = records[records.length - 1].target;
  const height = draggedField.style.height;
  if (!height) return;
  panelResizeObserver.disconnect();
  for (const field of converterFields) {
    if (field.style.height !== height) field.style.height = height;
  }
  for (const field of converterFields) {
    panelResizeObserver.observe(field, { attributes: true, attributeFilter: ['style'] });
  }
});
for (const field of converterFields) {
  panelResizeObserver.observe(field, { attributes: true, attributeFilter: ['style'] });
}
const feedback = document.getElementById('feedback');
const copyButton = document.getElementById('copy-button');
const mode = document.body.dataset.mode;
const locale = document.body.dataset.lang || 'en';
const localized = window.decodexLocale;
const openResultButton = mode === 'decode' ? document.getElementById('open-result-url') : null;
const resultHost = openResultButton && document.getElementById('result-host');
const formatSelect = mode === 'encode' ? document.getElementById('base64-format') : null;
const conversionActions = mode === 'decode' ? document.getElementById('conversion-actions') : null;
const normalizeButton = conversionActions && document.getElementById('conversion-normalize');
const charsetButton = conversionActions && document.getElementById('conversion-charset');
const fileLink = conversionActions && document.getElementById('conversion-file');
let resultText = '';
let resultDestination = '';
let pastedInput;
let pendingPaste;
let normalizationText;
let fileInputText;
let nestedUnwrap;
const unwrapButton = (() => {
  if (!conversionActions || typeof document.createElement !== 'function') return null;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'conversion-unwrap';
  btn.hidden = true;
  conversionActions.append?.(btn);
  return btn;
})();

function syncResultDestination() {
  if (!openResultButton) return;
  openResultButton.hidden = true;
  resultHost.textContent = '';
  resultDestination = '';
  const text = resultText.trim();
  if (!/^https?:\/\/[^\s\\\u0000-\u001f\u007f-\u009f]+$/i.test(text) || /\p{Bidi_Control}/u.test(resultText)) return;
  try {
    const url = new URL(text);
    const authority = text.slice(text.indexOf('//') + 2).split(/[/?#]/, 1)[0];
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || !authority || authority.includes('@')) return;
    resultDestination = url.href;
    resultHost.textContent = url.host;
    openResultButton.hidden = false;
  } catch { /* A malformed URL remains plain text. */ }
}
// Keep user-derived URLs out of outbound anchors that analytics can collect.
openResultButton?.addEventListener('click', event => {
  if (event.isTrusted && resultDestination) window.open(resultDestination, '_blank', 'noopener,noreferrer');
});
const koreanMessages = {
  "Please use text smaller than 5 MB.": "5MB보다 작은 텍스트를 입력하세요.",
  "Paste a Base64 string to get started.": "Base64 문자열을 입력하거나 붙여넣으세요.",
  "Please use Base64 representing less than 5 MB.": "디코딩 결과가 5MB보다 작은 Base64를 입력하세요.",
  "This is not valid Base64. Check the characters and padding, then try again.": "올바른 Base64 형식이 아닙니다. 문자와 패딩(=)을 확인하세요.",
  "This Base64 contains binary data or invalid UTF-8. This tool decodes text only.": "바이너리 데이터이거나 올바른 UTF-8 텍스트가 아닙니다. 이 도구는 텍스트만 디코딩합니다.",
  "Enter some text to get started.": "변환할 텍스트를 입력하세요.",
  "Encoded successfully. Your result is ready to copy.": "인코딩이 완료됐습니다. 결과를 복사할 수 있습니다.",
  "Decoded successfully. Your result is ready to copy.": "디코딩이 완료됐습니다. 결과를 복사할 수 있습니다.",
  "Converts automatically as you type or paste. Turn off to convert manually.": "입력하거나 붙여넣으면 자동으로 변환합니다. 끄면 버튼으로 직접 변환할 수 있습니다.",
  "Auto convert is off. Click the conversion button below to convert your input.": "자동 변환이 꺼져 있습니다. 아래 변환 버튼을 눌러 변환하세요.",
  "Copied to clipboard.": "클립보드에 복사했습니다.",
  "Automatic copying is unavailable. The result is selected; press Ctrl+C or ⌘C to copy.": "자동 복사를 사용할 수 없습니다. 선택된 결과를 Ctrl+C 또는 ⌘C로 복사하세요."
};
function t(text) { return window.decodexCharsetMessages?.[locale]?.[text] || localized?.messages[text] || (locale === 'ko' ? koreanMessages[text] || text : text); }

const charsetSelect = document.getElementById('charset-select');
const selectedEncoding = () => charsetSelect?.value || 'utf-8';
const selectedFormat = () => formatSelect?.value === 'base64url' ? 'base64url' : 'base64';

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_BASE64_UNITS = Math.ceil(MAX_BYTES / 3) * 4;
const MAX_DECODE_INPUT_UNITS = MAX_BASE64_UNITS + 1024 * 1024;
const RAW_INPUT_LIMIT = mode === 'encode' ? MAX_BYTES : MAX_DECODE_INPUT_UNITS;
let copyVersion = 0;
const autoConvertButton = document.getElementById('auto-convert-button');
let autoConvert = Boolean(autoConvertButton);
let autoConvertTimer;
let composing = false;
let analyticsTimer;
let pendingAnalytics;
let autoAttemptStarted = false;
const analyticsEncodings = new Set(['utf-8', 'ascii', 'iso-8859-1',
  ...(window.decodexCharsets?.common ?? []).map(([id]) => id),
  ...(window.decodexCharsets?.other ?? []).map(([id]) => id)]);

// Only fixed categories are sent: never text, results, lengths, or error messages.
function trackUsage(eventName, parameters = {}) {
  if (window['ga-disable-G-XVJFGV14XL']) return;
  if (typeof gtag !== 'function') return;
  try {
    gtag('event', eventName, {
      send_to: 'G-XVJFGV14XL',
      conversion_mode: mode,
      ui_language: locale,
      ...parameters
    });
  } catch { /* Analytics must never interrupt conversion or copying. */ }
}
function cancelAnalytics() {
  clearTimeout(analyticsTimer);
  pendingAnalytics = undefined;
}
function flushAnalytics() {
  const report = pendingAnalytics;
  cancelAnalytics();
  report?.();
}
function textAnalyticsParameters(trigger, encoding, format) {
  const parameters = { conversion_method: trigger };
  if (analyticsEncodings.has(encoding)) parameters.character_encoding = encoding;
  if (mode === 'encode') parameters.output_format = format;
  return parameters;
}
function trackConversionStart(parameters) {
  const isAuto = parameters.conversion_method === 'auto';
  if (isAuto && autoAttemptStarted) return;
  autoAttemptStarted = isAuto;
  trackUsage('text_convert_start', parameters);
}
function trackConversion(outcome, parameters, errorType) {
  cancelAnalytics();
  if (typeof gtag !== 'function') return;
  const isAuto = parameters.conversion_method === 'auto';
  const report = () => {
    if (isAuto) autoAttemptStarted = false;
    trackUsage(`${mode}_${outcome}`, errorType ? { ...parameters, error_type: errorType } : parameters);
  };
  // Keep intermediate auto results out of the reports, unless the result is copied.
  if (isAuto) {
    pendingAnalytics = report;
    analyticsTimer = setTimeout(flushAnalytics, 1500);
  } else report();
}
function conversionError(code, text) {
  const error = new Error(t(text));
  error.code = code;
  return error;
}
function rawInputLimitError() {
  return conversionError('raw_input_limit', input.dataset?.rawInputMessage ||
    'Text input is too large. Use the file converter for larger data.');
}
function cancelAutoConvert() {
  clearTimeout(autoConvertTimer);
}
function scheduleAutoConvert() {
  cancelAutoConvert();
  resetResult();
  const text = sourceInput();
  if (text.length > RAW_INPUT_LIMIT) {
    const error = rawInputLimitError();
    showConversionError(error, text);
    if (autoConvert && !composing) {
      const parameters = textAnalyticsParameters('auto', selectedEncoding(), selectedFormat());
      trackConversionStart(parameters);
      trackConversion('error', parameters, error.code);
    }
    return;
  }
  const hasInput = mode === 'encode' ? text.length : text.trim().length;
  if (!autoConvert || !hasInput) autoAttemptStarted = false;
  if (autoConvert && !composing && hasInput) {
    autoConvertTimer = setTimeout(() => convert('auto'), 250);
  }
}
function syncCopyButton() {
  copyButton.disabled = !resultText;
  syncResultDestination();
}
function message(text, error = false) {
  feedback.textContent = text;
  feedback.classList.toggle('error', error);
}
function resetResult() {
  cancelAnalytics();
  copyVersion++;
  resultText = '';
  output.value = '';
  syncConversionActions();
  input.removeAttribute('aria-invalid');
  message('');
  syncCopyButton();
}
function encodeText(text, encoding = selectedEncoding(), format = 'base64') {
  if (text.length > MAX_BYTES) throw rawInputLimitError();
  let bytes;
  try {
    bytes = encoding === 'utf-8' ? new TextEncoder().encode(text) : window.decodexCharsets.encode(text, encoding);
  } catch {
    throw conversionError('unrepresentable_text', 'These characters cannot be represented in the selected encoding. Choose UTF-8 or change the text.');
  }
  if (bytes.length > MAX_BYTES) throw conversionError("size_limit", "Please use text smaller than 5 MB.");
  if (typeof bytes.toBase64 === 'function') {
    return bytes.toBase64({alphabet: format, omitPadding: format === 'base64url'});
  }
  const chunks = [];
  for (let i = 0; i < bytes.length; i += 8192) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
  }
  const encoded = btoa(chunks.join(''));
  return format === 'base64url' ? encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : encoded;
}
function normalizeBase64(text) {
  if (text.length > MAX_DECODE_INPUT_UNITS) throw rawInputLimitError();
  const normalized = text.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!normalized) throw conversionError("empty_input", "Paste a Base64 string to get started.");
  if (normalized.length > MAX_BASE64_UNITS) throw conversionError("size_limit", "Please use Base64 representing less than 5 MB.");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized) || normalized.length % 4 === 1 || (normalized.includes('=') && normalized.length % 4 !== 0)) {
    throw conversionError("invalid_base64", "This is not valid Base64. Check the characters and padding, then try again.");
  }
  return normalized + '='.repeat((4 - normalized.length % 4) % 4);
}
function decodeText(text, encoding = selectedEncoding()) {
  const normalized = normalizeBase64(text);
  let bytes;
  try {
    if (typeof Uint8Array.fromBase64 === 'function') {
      bytes = Uint8Array.fromBase64(normalized);
    } else {
      const binary = atob(normalized);
      bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    }
  }
  catch { throw conversionError("invalid_base64", "This is not valid Base64. Check the characters and padding, then try again."); }
  if (bytes.length > MAX_BYTES) throw conversionError("size_limit", "Please use Base64 representing less than 5 MB.");
  try {
    return encoding === 'utf-8'
      ? new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
      : window.decodexCharsets.decode(bytes, encoding);
  } catch {
    throw conversionError(encoding === 'utf-8' ? 'invalid_utf8' : 'invalid_encoding',
      encoding === 'utf-8' ? 'This Base64 contains binary data or invalid UTF-8. This tool decodes text only.'
      : 'The bytes are invalid for this encoding. Check the original encoding or whether the data is a binary file.');
  }
}
function sourceInput() {
  return pastedInput?.display === input.value ? pastedInput.raw : input.value;
}
function setSourceInput(text) {
  pendingPaste = pastedInput = undefined;
  input.value = text;
}
function clipboardOffset(text, displayOffset) {
  const crlf = /\r\n/g;
  let match;
  while ((match = crlf.exec(text)) && match.index < displayOffset) displayOffset++;
  return displayOffset;
}
function rejectOversizedPaste(event) {
  event.preventDefault();
  cancelAutoConvert();
  syncConversionActions(mode === 'decode' ? { file: true } : undefined);
  message(rawInputLimitError().message, true);
}
function rememberPaste(event) {
  pendingPaste = undefined;
  const paste = event.clipboardData?.getData('text/plain');
  if (!paste) return;
  const displayed = input.value;
  const start = input.selectionStart;
  const end = input.selectionEnd;
  if (displayed.length - (end - start) + paste.length > RAW_INPUT_LIMIT) {
    rejectOversizedPaste(event);
    return;
  }
  if (mode !== 'encode') return;
  const source = sourceInput();
  if (!paste.includes('\r') && source === displayed) return;
  const rawStart = source === displayed ? start : clipboardOffset(source, start);
  const rawEnd = source === displayed ? end : clipboardOffset(source, end);
  if (source.length - (rawEnd - rawStart) + paste.length > RAW_INPUT_LIMIT) {
    rejectOversizedPaste(event);
    return;
  }
  const raw = source.slice(0, rawStart) + paste + source.slice(rawEnd);
  const display = displayed.slice(0, start) + paste.replace(/\r\n?/g, '\n') + displayed.slice(end);
  if (raw.replace(/\r\n?/g, '\n') === display) pendingPaste = { raw, display };
}
function syncConversionActions({ normalize, charset, file, unwrap } = {}) {
  if (!conversionActions) return;
  normalizationText = normalize;
  fileInputText = typeof file === 'string' ? file : undefined;
  nestedUnwrap = unwrap;
  normalizeButton.hidden = !normalize;
  charsetButton.hidden = !charset;
  fileLink.hidden = !file;
  if (unwrapButton) {
    unwrapButton.hidden = !unwrap;
    if (unwrap) {
      unwrapButton.textContent = locale === 'ko'
        ? `중첩 인코딩 ${unwrap.layers}단계 한 번에 풀기 →`
        : `Decode ${unwrap.layers} more ${unwrap.layers === 1 ? 'layer' : 'layers'} →`;
    }
  }
  conversionActions.hidden = !normalize && !charset && !file && !unwrap;
}
function detectNestedLayers(initial, encoding) {
  let current = initial;
  let layers = 0;
  const seen = new Set([current]);
  for (let i = 0; i < 6; i++) {
    const trimmed = current.trim();
    if (trimmed.length < 4 || trimmed.length > 100000) break;
    let next;
    if (/%[0-9A-Fa-f]{2}/.test(trimmed) && !/\s/.test(trimmed)) {
      try {
        const pct = decodeURIComponent(trimmed);
        if (pct !== trimmed) next = pct;
      } catch {}
    }
    if (next === undefined && /^[A-Za-z0-9+/_-]+=*$/.test(trimmed) && trimmed.length % 4 !== 1) {
      try {
        const candidate = decodeText(trimmed, encoding);
        if (candidate && candidate !== trimmed && !/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFD]/.test(candidate)) {
          next = candidate;
        }
      } catch {}
    }
    if (!next || seen.has(next)) break;
    seen.add(next);
    current = next;
    layers++;
  }
  return layers > 0 ? { text: current, layers } : undefined;
}
function wrappedInput(text) {
  const source = text.trim();
  let value = source;
  if (source.startsWith('"')) {
    try { value = JSON.parse(source); }
    catch { return; }
    if (typeof value !== 'string') return;
  } else if (!/^data:/i.test(source)) {
    return;
  }
  const data = /^data:([^,]*);base64,([\s\S]*)$/i.exec(value.trim());
  const payload = data ? data[2] : value;
  try { normalizeBase64(payload); }
  catch (error) {
    if (error.code === 'size_limit') return { file: value, message: 'fileMessage' };
    return;
  }
  if (data) {
    const mime = data[1].split(';', 1)[0].trim().toLowerCase();
    if (mime && !mime.startsWith('text/') && !/^application\/(?:json|xml|javascript|[^;]+\+(?:json|xml))$/.test(mime)) {
      return { file: value, message: 'fileMessage' };
    }
  }
  return { normalize: payload.trim(), message: 'wrappedMessage' };
}
function showConversionError(error, text) {
  let actions;
  if (mode === 'decode') {
    if (error.code === 'invalid_base64') actions = wrappedInput(text);
    if (error.code === 'invalid_utf8' || error.code === 'invalid_encoding') actions = { charset: true, file: text };
    if (error.code === 'size_limit') actions = { file: text };
    if (error.code === 'raw_input_limit') actions = { file: true };
  }
  syncConversionActions(actions);
  message(conversionActions?.dataset?.[actions?.message] || error.message, true);
  input.setAttribute('aria-invalid', 'true');
}
async function convert(trigger = 'manual') {
  cancelAutoConvert();
  resetResult();
  const text = sourceInput();
  const encoding = selectedEncoding();
  const format = selectedFormat();
  const parameters = textAnalyticsParameters(trigger, encoding, format);
  trackConversionStart(parameters);
  if (!text) { message(mode === 'encode' ? t("Enter some text to get started.") : t("Paste a Base64 string to get started."), true); input.setAttribute('aria-invalid', 'true'); input.focus(); trackConversion('error', parameters, 'empty_input'); return; }
  try {
    if (text.length > RAW_INPUT_LIMIT) throw rawInputLimitError();
    const version = copyVersion;
    if (mode === 'encode' && !['utf-8','ascii','iso-8859-1'].includes(encoding)) {
      // Bound input before loading a codec or allocating legacy output.
      if (new TextEncoder().encode(text).length > MAX_BYTES) throw conversionError('size_limit','Please use text smaller than 5 MB.');
      message(t('Loading character encoding…'));
      try { await window.decodexCharsets.loadEncoder(); }
      catch {
        if (version !== copyVersion) return;
        throw conversionError('encoder_unavailable','Could not load the encoder. Check your connection and try again.');
      }
      if (version !== copyVersion || text !== sourceInput() || encoding !== selectedEncoding() || format !== selectedFormat() || (trigger === 'auto' && (!autoConvert || composing))) return;
    }
    resultText = mode === 'encode' ? encodeText(text, encoding, format) : decodeText(text, encoding);
    output.value = resultText;
    syncCopyButton();
    if (mode === 'decode') {
      const unwrap = detectNestedLayers(resultText, encoding);
      if (unwrap) syncConversionActions({ unwrap });
    }
    message(mode === 'encode' ? t("Encoded successfully. Your result is ready to copy.") : t("Decoded successfully. Your result is ready to copy."));
    trackConversion('success', parameters);
  } catch (error) {
    trackConversion('error', parameters, ['empty_input', 'size_limit', 'raw_input_limit', 'invalid_base64', 'invalid_utf8', 'invalid_encoding', 'unrepresentable_text', 'encoder_unavailable'].includes(error.code) ? error.code : 'conversion_failed');
    showConversionError(error, text);
  }
}
document.getElementById('converter').addEventListener('submit', event => { event.preventDefault(); convert(); });
input.addEventListener('paste', rememberPaste);
input.addEventListener('input', event => {
  if (pendingPaste?.display === input.value && (!event?.inputType || event.inputType === 'insertFromPaste')) {
    pastedInput = pendingPaste;
  } else if (pastedInput?.display !== input.value) {
    pastedInput = undefined;
  }
  pendingPaste = undefined;
  scheduleAutoConvert();
});
formatSelect?.addEventListener('change', scheduleAutoConvert);
normalizeButton?.addEventListener('click', () => {
  if (normalizationText) {
    setSourceInput(normalizationText);
    input.focus();
    convert();
  }
});
unwrapButton?.addEventListener('click', () => {
  if (!nestedUnwrap) return;
  const { text: unwrapped, layers } = nestedUnwrap;
  resultText = unwrapped;
  output.value = unwrapped;
  syncConversionActions();
  syncCopyButton();
  message(locale === 'ko'
    ? `중첩 인코딩 ${layers}단계를 한 번에 풀었습니다.`
    : `Decoded ${layers} nested ${layers === 1 ? 'layer' : 'layers'}.`);
});
charsetButton?.addEventListener('click', () => charsetSelect.focus());
fileLink?.addEventListener('click', () => {
  if (fileInputText) document.getElementById('file-form')?.dispatchEvent(new CustomEvent('decodex:stage-base64', { detail: fileInputText }));
});
function updateCharsetCaption() {
  const caption = document.getElementById('charset-value');
  if (caption) caption.textContent = charsetSelect.selectedOptions?.[0]?.textContent || 'UTF-8';
}
if (charsetSelect) charsetSelect.addEventListener('change', () => {
  updateCharsetCaption();
  scheduleAutoConvert();
});
input.addEventListener('compositionstart', () => { composing = true; cancelAutoConvert(); cancelAnalytics(); });
input.addEventListener('compositionend', () => { composing = false; scheduleAutoConvert(); });
if (autoConvertButton) {
  autoConvertButton.addEventListener('click', () => {
    autoConvert = !autoConvert;
    autoConvertButton.setAttribute('aria-pressed', String(autoConvert));
    autoConvertButton.textContent = localized
      ? `${localized.auto}: ${autoConvert ? localized.on : localized.off}`
      : locale === 'ko'
      ? `자동 변환: ${autoConvert ? '켜짐' : '꺼짐'}`
      : `Auto convert: ${autoConvert ? 'ON' : 'OFF'}`;
    document.getElementById('auto-convert-hint').textContent = autoConvert
      ? t("Converts automatically as you type or paste. Turn off to convert manually.")
      : t("Auto convert is off. Click the conversion button below to convert your input.");
    cancelAutoConvert();
    cancelAnalytics();
    autoAttemptStarted = false;
    if (autoConvert) scheduleAutoConvert();
  });
}
input.addEventListener('keydown', event => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); convert(); } });
document.getElementById('clear-button').addEventListener('click', () => { setSourceInput(''); cancelAutoConvert(); resetResult(); autoAttemptStarted = false; input.focus(); });
document.getElementById('example-button').addEventListener('click', async () => {
  const encoding = selectedEncoding();
  const samples = {'euc-kr':'안녕하세요','shift_jis':'こんにちは','euc-jp':'こんにちは',gbk:'你好',gb18030:'你好',big5:'你好','windows-1251':'Привет','koi8-r':'Привет','koi8-u':'Привет',ibm866:'Привет','windows-1252':'Café','iso-8859-1':'Café'};
  const example = encoding === 'utf-8' ? (localized?.example || 'Hello, Decodex! 안녕하세요 👋') : (samples[encoding] || 'Hello, Decodex!');
  cancelAutoConvert(); resetResult();
  const version = copyVersion;
  try {
    if (mode === 'decode' && !['utf-8','ascii','iso-8859-1'].includes(encoding)) {
      message(t('Loading character encoding…'));
      await window.decodexCharsets.loadEncoder();
    }
    if (version !== copyVersion || encoding !== selectedEncoding()) return;
    setSourceInput(mode === 'encode' ? example : encodeText(example, encoding));
    scheduleAutoConvert(); input.focus();
  } catch {
    if (version === copyVersion) message(t('Could not load the encoder. Check your connection and try again.'), true);
  }
});
copyButton.addEventListener('click', async () => {
  const version = copyVersion;
  const text = resultText;
  if (!text) return;
  flushAnalytics();
  try {
    await navigator.clipboard.writeText(text);
    trackUsage('result_copy');
    if (version === copyVersion) message(t("Copied to clipboard."));
  } catch {
    if (version !== copyVersion) return;
    output.focus(); output.select();
    message(t("Automatic copying is unavailable. The result is selected; press Ctrl+C or \u2318C to copy."));
  }
});
output.addEventListener('copy', event => {
  if (!resultText || output.selectionStart !== 0 || output.selectionEnd !== output.value.length) return;
  if (resultText !== output.value && event.clipboardData) {
    event.clipboardData.setData('text/plain', resultText);
    event.preventDefault();
  }
  flushAnalytics();
  trackUsage('result_copy');
});
syncCopyButton();

// Only named public demonstrations are read from the URL, never user text.
if (window.location && typeof URLSearchParams !== 'undefined') {
  const examples = mode === 'encode'
    ? {
      unicode: { value: '안녕하세요 😀' },
      'hangul-utf8': { value: '한글', encoding: 'utf-8' },
      'hangul-cp949': { value: '한글', encoding: 'euc-kr' },
      'emoji-base64url': { value: '😀', encoding: 'utf-8', format: 'base64url' }
    }
    : {
      base64url: { value: '8J-YgA' },
      padding: { value: 'Zg' },
      'padding-error': { value: 'Zg=' },
      unicode: { value: '7JWI64WV7ZWY7IS47JqUIPCfmIA=' },
      'hangul-utf8': { value: '7ZWc6riA', encoding: 'utf-8' },
      'hangul-cp949': { value: 'x9Gx2w==', encoding: 'euc-kr' },
      'chinese-utf8': { value: '5L2g5aW9', encoding: 'utf-8' },
      'chinese-gb18030': { value: 'xOO6ww==', encoding: 'gb18030' },
      'ola-utf8': { value: 'T2zDoQ==', encoding: 'utf-8' },
      'ola-windows1252': { value: 'T2zh', encoding: 'windows-1252' }
    };
  function showExample(fromFragment) {
    const preset = fromFragment
      ? new URLSearchParams(window.location.hash.slice(1)).get('example')
      : new URLSearchParams(window.location.search).get('example');
    if (!Object.prototype.hasOwnProperty.call(examples, preset)) return;
    const example = examples[preset];
    if (example.encoding && charsetSelect) {
      charsetSelect.value = example.encoding;
      updateCharsetCaption();
    }
    if (example.format && formatSelect) formatSelect.value = example.format;
    setSourceInput(example.value);
    scheduleAutoConvert();
    if (fromFragment) document.getElementById('converter').scrollIntoView?.();
  }
  const hasExampleFragment = () => window.location.hash?.startsWith('#example=');
  showExample(hasExampleFragment());
  window.addEventListener?.('hashchange', () => { if (hasExampleFragment()) showExample(true); });
  document.addEventListener?.('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest?.('a[href^="#example="]');
    if (link && link.hash === window.location.hash) showExample(true);
  });
}
