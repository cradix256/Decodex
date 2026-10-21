'use strict';
// Fixed public fixtures, shared by the published guide experiments and build checks.
// No visitor input, network requests, timing benchmarks or production data.
globalThis.decodexGuideCases = (() => {
  const cases = [
    ['errors', 'clean', 'SGVsbG8=', 'decode', 'Hello'],
    ['errors', 'partial', 'Zg=', 'reject', 'error'],
    ['errors', 'truncated', 'A', 'reject', 'error'],
    ['errors', 'binary-text', '/w==', 'reject', 'error'],
    ['errors', 'binary-file', '00 ff 01 80', 'file', 'AP8BgA== → 00 ff 01 80'],
    ['errors', 'binary-hash', '00 ff 01 80', 'hash', 'edc81f7e4ee358fb91e94bd9bd74079c3dcba36f40f2c8a36e7ae0567afecc8f'],
    ['charset', 'utf8', '한글 · UTF-8', 'utf8', 'ed 95 9c ea b8 80 → 7ZWc6riA → 한글'],
    ['charset', 'cp949', '한글 · EUC-KR / CP949', 'cp949', 'c7 d1 b1 db → x9Gx2w== → 한글'],
    ['charset', 'wrong-charset', 'x9Gx2w== · UTF-8', 'wrong', 'error'],
    ['charset', 'accent', 'Café · UTF-8 → Windows-1252', 'mojibake', 'CafÃ©'],
    ['charset', 'unsupported', '😀 · EUC-KR / CP949', 'unsupported', 'error'],
    ['url', 'raw-query', '?v=8J+YgA==', 'raw-query', '8J YgA=='],
    ['url', 'safe-query', 'URLSearchParams.set("v", "8J+YgA==")', 'safe-query', '8J+YgA=='],
    ['url', 'url-alphabet', '8J-YgA', 'decode', '😀'],
    ['url', 'percent', 'SGVsbG8%3D', 'percent', 'Hello'],
    ['padding', 'one-byte', 'f', 'encode', 'Zg=='],
    ['padding', 'two-bytes', 'fo', 'encode', 'Zm8='],
    ['padding', 'three-bytes', 'foo', 'encode', 'Zm9v'],
    ['padding', 'equals', '=', 'encode', 'PQ=='],
    ['padding', 'unpadded', 'Zg', 'decode', 'f'],
    ['padding', 'partial-padding', 'Zg=', 'reject', 'error'],
    ['padding', 'invalid-length', 'A', 'reject', 'error'],
    ['javascript', 'btoa-unicode', 'btoa("한글")', 'btoa-unicode', 'error'],
    ['javascript', 'btoa-latin1', 'btoa("é")', 'btoa-latin1', '6Q=='],
    ['javascript', 'utf8-accent', 'é · TextEncoder', 'encode-accent', 'w6k='],
    ['javascript', 'normalization', 'é / e + U+0301', 'normalization', 'w6k= / ZcyB'],
    ['javascript', 'chunked', '100000 × a', 'chunked', '100000 → 133336 → 100000'],
  ].map(([group,id,input,op,expected]) => ({group,id,input,op,expected}));
  const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join(' ');
  function encode(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(binary);
  }
  function decode(value) {
    const bytes = globalThis.decodexFiles.decode(value);
    return new TextDecoder('utf-8', {fatal:true}).decode(bytes);
  }
  async function evaluate(c) {
    const files = globalThis.decodexFiles, codecs = globalThis.window.decodexCharsets;
    switch (c.op) {
      case 'encode': return encode(c.input);
      case 'decode': case 'reject': return decode(c.input);
      case 'file': {
        const bytes = Uint8Array.from([0,255,1,128]);
        const encoded = files.encode(bytes);
        return encoded + ' → ' + hex(files.decode('data:application/octet-stream;base64,' + encoded));
      }
      case 'hash': {
        const source = Uint8Array.from([0,255,1,128]);
        const restored = files.decode(files.encode(source));
        const digest = b => crypto.subtle.digest('SHA-256', b).then(x => hex(new Uint8Array(x)).replaceAll(' ',''));
        const before = await digest(source), after = await digest(restored);
        if (before !== after) throw new Error('Hash mismatch');
        return after;
      }
      case 'utf8': case 'cp949': {
        const id = c.op === 'cp949' ? 'euc-kr' : 'utf-8';
        await codecs.loadEncoder();
        const bytes = codecs.encode('한글', id);
        return hex(bytes) + ' → ' + files.encode(bytes) + ' → ' + codecs.decode(bytes, id);
      }
      case 'wrong': return codecs.decode(files.decode('x9Gx2w=='), 'utf-8');
      case 'mojibake': return codecs.decode(new TextEncoder().encode('Café'), 'windows-1252');
      case 'unsupported': await codecs.loadEncoder(); return String(codecs.encode('😀', 'euc-kr'));
      case 'raw-query': return new URLSearchParams('v=8J+YgA==').get('v');
      case 'safe-query': { const p = new URLSearchParams(); p.set('v', '8J+YgA=='); return new URLSearchParams(p.toString()).get('v'); }
      case 'percent': return decode(decodeURIComponent('SGVsbG8%3D'));
      case 'btoa-unicode': return btoa('한글');
      case 'btoa-latin1': return btoa('é');
      case 'encode-accent': return encode('é');
      case 'normalization': return encode('\u00e9') + ' / ' + encode('e\u0301');
      case 'chunked': { const value = 'a'.repeat(100000), encoded = encode(value), restored = decode(encoded); if (restored !== value) throw new Error('Round trip mismatch'); return `${value.length} → ${encoded.length} → ${restored.length}`; }
      default: throw new Error('Unknown fixture');
    }
  }
  async function run(group) {
    const results = [];
    for (const c of cases.filter(c => c.group === group)) {
      let actual;
      try { actual = await evaluate(c); } catch { actual = 'error'; }
      results.push({...c,actual,pass:actual === c.expected});
    }
    return results;
  }
  return {cases,run};
})();
