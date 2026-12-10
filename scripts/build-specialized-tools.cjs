// Generate specialized Base64 & JWT landing pages for English and Korean.
const fs = require('node:fs');
const path = require('node:path');
const { root, origin } = require('./site-release.cjs');

const esc = value => String(value)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const toolRoutes = ['base64-to-image.html', 'image-to-base64.html', 'jwt-decoder.html'];
const languages = ['en', 'ko'];

const navText = {
  en: {
    brandAlt: 'Decodex home',
    navLabel: 'Main navigation',
    decode: 'Decode', encode: 'Encode', guides: 'Guides',
    dark: 'Dark mode', langLabel: 'Language', langName: 'English',
    toolsLabel: 'Specialized tools',
    tabDecode: 'Base64 Decode', tabEncode: 'Base64 Encode',
    tabB64Img: 'Base64 to Image', tabImgB64: 'Image to Base64', tabJwt: 'JWT Decoder',
    footerLabel: 'Site information', about: 'About', privacy: 'Privacy', contact: 'Contact',
    otherTitle: 'More online tools',
    otherBody: 'Convert images, test your keyboard, and use other handy tools in your browser.',
    otherLink: 'Explore Altomono tools',
  },
  ko: {
    brandAlt: '디코덱스 홈',
    navLabel: '주 메뉴',
    decode: '디코딩', encode: '인코딩', guides: '가이드',
    dark: '다크 모드', langLabel: '언어', langName: '한국어',
    toolsLabel: '전용 변환 도구',
    tabDecode: 'Base64 디코딩', tabEncode: 'Base64 인코딩',
    tabB64Img: 'Base64 → 이미지', tabImgB64: '이미지 → Base64', tabJwt: 'JWT 디코더',
    footerLabel: '사이트 정보', about: '사이트 소개', privacy: '개인정보처리방침', contact: '문의',
    otherTitle: '다른 온라인 도구',
    otherBody: '이미지 변환부터 키보드 테스트까지, 브라우저에서 바로 사용할 수 있어요.',
    otherLink: 'Altomono 도구 보기',
  },
};

const specs = {
  'base64-to-image.html': {
    toolAttr: 'base64-to-image',
    script: '/image-tool.js',
    en: {
      title: 'Base64 to Image Decoder & Preview Online | Decodex',
      h1: 'Base64 to Image Decoder',
      description: 'Convert Base64 or a data:image URL back into a PNG, JPEG, WebP, GIF, or SVG image in your browser. Inspect dimensions, format, and download instantly.',
      eyebrow: 'FREE ONLINE BASE64 IMAGE TOOL',
      breadcrumb: 'Base64 to Image',
      body: `
<div class="tool-grid">
  <section class="tool-panel" aria-labelledby="b64-img-in-label">
    <div class="tool-panel-header">
      <label id="b64-img-in-label" for="b64-image-input">Base64 or Data URL input</label>
      <div class="tool-button-row">
        <button type="button" id="sample-image-btn" class="tool-secondary-btn">Try sample PNG</button>
        <button type="button" id="clear-image-btn" class="tool-secondary-btn">Clear</button>
      </div>
    </div>
    <textarea id="b64-image-input" class="tool-textarea" placeholder="Paste Base64 (e.g. iVBORw0KGgo...) or data:image/png;base64,..." spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
    <p id="tool-status" class="tool-status" role="status" aria-live="polite"></p>
  </section>
  <section class="tool-panel" aria-labelledby="b64-img-out-label">
    <div class="tool-panel-header">
      <h2 id="b64-img-out-label">Decoded image preview</h2>
      <a id="download-image-btn" class="primary-button" hidden>Download image ↓</a>
    </div>
    <div class="image-preview-box">
      <img id="image-preview" alt="Decoded image preview" hidden>
      <p id="image-preview-empty" class="image-preview-empty">Your decoded image preview will appear here.</p>
    </div>
    <div id="image-meta" class="tool-meta" aria-live="polite"></div>
  </section>
</div>
<section class="tool-guide">
  <h2>How Base64 to Image decoding works</h2>
  <p>Paste either a raw Base64 string (such as <code>iVBORw0KGgo...</code> for PNG or <code>/9j/4AAQ...</code> for JPEG) or a complete <code>data:image/...;base64,...</code> Data URL. Decodex strips whitespace and surrounding quotes, decodes the bytes locally in your browser, and inspects the file magic bytes to detect PNG, JPEG, GIF, WebP, BMP, ICO, AVIF, or SVG automatically.</p>
  <h2>Common Base64 image prefixes</h2>
  <ul>
    <li><code>iVBORw0KGgo</code> — PNG image (<code>89 50 4E 47</code>)</li>
    <li><code>/9j/</code> — JPEG image (<code>FF D8 FF</code>)</li>
    <li><code>R0lGOD</code> — GIF image (<code>GIF87a</code> / <code>GIF89a</code>)</li>
    <li><code>UklGR</code> — WebP image (<code>RIFF...WEBP</code>)</li>
    <li><code>PHN2Zy</code> — SVG vector image (<code>&lt;svg</code>)</li>
  </ul>
  <h2>Frequently asked questions</h2>
  <details><summary>Are my Base64 images uploaded to a server?</summary><p>No. All Base64 decoding and image rendering happen locally inside your browser using Blob URLs. Your image data never leaves your device.</p></details>
  <details><summary>Does it work with or without the data:image/png;base64, prefix?</summary><p>Yes. You can paste either a full Data URL or a raw Base64 payload; the tool automatically strips the prefix and detects the real image format from the decoded bytes.</p></details>
  <details><summary>Why does my Base64 string decode without showing an image?</summary><p>If the decoded bytes do not start with a valid image signature, the payload may be truncated, double-encoded, gzip-compressed (starting with H4sI), or a non-image file such as a PDF. Use the <a href="/#file-converter">general file decoder</a> for non-image files.</p></details>
  <p>Related guides: <a href="/articles/data-url-to-base64.html">Extract Base64 from a data URL</a> · <a href="/articles/base64-png-signature.html">Check PNG signature (iVBORw0KGgo)</a> · <a href="/image-to-base64.html">Convert Image to Base64 →</a></p>
</section>`,
    },
    ko: {
      title: 'Base64 이미지 변환 · 디코딩 미리보기 및 다운로드 | 디코덱스',
      h1: 'Base64 이미지 변환 (디코딩)',
      description: 'Base64 문자열이나 data:image URL을 브라우저에서 바로 PNG, JPEG, WebP, GIF, SVG 이미지로 복원하고 미리보기·다운로드하세요. 서버 전송 없이 로컬에서 처리됩니다.',
      eyebrow: '무료 온라인 BASE64 이미지 복원 도구',
      breadcrumb: 'Base64 → 이미지',
      body: `
<div class="tool-grid">
  <section class="tool-panel" aria-labelledby="b64-img-in-label">
    <div class="tool-panel-header">
      <label id="b64-img-in-label" for="b64-image-input">Base64 또는 Data URL 입력</label>
      <div class="tool-button-row">
        <button type="button" id="sample-image-btn" class="tool-secondary-btn">샘플 PNG 넣기</button>
        <button type="button" id="clear-image-btn" class="tool-secondary-btn">비우기</button>
      </div>
    </div>
    <textarea id="b64-image-input" class="tool-textarea" placeholder="iVBORw0KGgo... 또는 data:image/png;base64,... 문자열을 붙여넣으세요" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
    <p id="tool-status" class="tool-status" role="status" aria-live="polite"></p>
  </section>
  <section class="tool-panel" aria-labelledby="b64-img-out-label">
    <div class="tool-panel-header">
      <h2 id="b64-img-out-label">복원된 이미지 미리보기</h2>
      <a id="download-image-btn" class="primary-button" hidden>이미지 다운로드 ↓</a>
    </div>
    <div class="image-preview-box">
      <img id="image-preview" alt="복원된 이미지 미리보기" hidden>
      <p id="image-preview-empty" class="image-preview-empty">Base64 문자열을 입력하면 이곳에 이미지가 바로 표시됩니다.</p>
    </div>
    <div id="image-meta" class="tool-meta" aria-live="polite"></div>
  </section>
</div>
<section class="tool-guide">
  <h2>Base64 문자열을 이미지로 복원하는 방법</h2>
  <p><code>iVBORw0KGgo...</code> 같은 순수 Base64 문자열이나 <code>data:image/png;base64,...</code> 형태의 Data URL을 그대로 붙여넣으세요. 따옴표와 줄바꿈을 자동으로 정리하고, 복원된 바이트의 파일 시그니처(매직 바이트)를 검사해 PNG, JPEG, GIF, WebP, BMP, ICO, AVIF, SVG 형식을 자동으로 판별합니다.</p>
  <h2>자주 보이는 Base64 이미지 시작 문자열</h2>
  <ul>
    <li><code>iVBORw0KGgo</code> — PNG 이미지 (<code>89 50 4E 47</code>)</li>
    <li><code>/9j/</code> — JPEG 이미지 (<code>FF D8 FF</code>)</li>
    <li><code>R0lGOD</code> — GIF 이미지 (<code>GIF87a</code> / <code>GIF89a</code>)</li>
    <li><code>UklGR</code> — WebP 이미지 (<code>RIFF...WEBP</code>)</li>
    <li><code>PHN2Zy</code> — SVG 벡터 이미지 (<code>&lt;svg</code>)</li>
  </ul>
  <h2>자주 묻는 질문</h2>
  <details><summary>입력한 Base64 이미지가 서버로 전송되나요?</summary><p>아니요. 모든 디코딩과 이미지 미리보기는 사용자의 브라우저 내부에서만 실행되며 외부 서버로 전송되지 않습니다.</p></details>
  <details><summary>data:image/png;base64, 접두어가 있어도 되나요?</summary><p>네. 접두어가 포함된 Data URL과 순수 Base64 문자열 모두 지원합니다. JSON에서 복사한 따옴표가 붙어 있어도 자동으로 제거합니다.</p></details>
  <details><summary>이미지 미리보기가 안 뜰 때는 어떻게 확인하나요?</summary><p>문자열이 중간에 잘렸거나, gzip으로 압축된 데이터(H4sI로 시작), 혹은 PDF 같은 비이미지 파일일 수 있습니다. 일반 파일은 <a href="/ko/#file-converter">파일 디코더</a>에서 복원할 수 있습니다.</p></details>
  <p>관련 가이드: <a href="/ko/articles/data-url-to-base64.html">Data URL에서 Base64 추출하기</a> · <a href="/ko/articles/base64-png-signature.html">iVBORw0KGgo PNG 시그니처 확인</a> · <a href="/ko/image-to-base64.html">이미지를 Base64로 변환 →</a></p>
</section>`,
    },
  },
  'image-to-base64.html': {
    toolAttr: 'image-to-base64',
    script: '/image-tool.js',
    en: {
      title: 'Image to Base64 Converter (Data URL, HTML & CSS) | Decodex',
      h1: 'Image to Base64 Converter',
      description: 'Convert PNG, JPEG, WebP, GIF, or SVG images to Base64, Data URL, HTML img tag, and CSS background-image code locally in your browser.',
      eyebrow: 'FREE ONLINE IMAGE TO BASE64 TOOL',
      breadcrumb: 'Image to Base64',
      body: `
<div class="tool-grid">
  <section class="tool-panel" aria-labelledby="img-up-label">
    <div class="tool-panel-header">
      <h2 id="img-up-label">Choose an image file</h2>
    </div>
    <input class="sr-only" type="file" id="img-file-input" accept="image/*">
    <label class="tool-dropzone" id="img-dropzone" for="img-file-input">
      <strong>Drag an image here or click to browse</strong>
      <span>PNG, JPEG, WebP, GIF, SVG, ICO, BMP · up to 25 MB · stays in your browser</span>
    </label>
    <p id="tool-status" class="tool-status" role="status" aria-live="polite"></p>
    <div id="img-upload-meta" class="tool-meta" aria-live="polite"></div>
    <div class="image-preview-box">
      <img id="img-upload-preview" alt="Uploaded image preview" hidden>
      <p id="img-upload-empty" class="image-preview-empty">Select an image to preview it and generate Base64 outputs.</p>
    </div>
  </section>
  <section class="tool-panel" aria-labelledby="img-out-label">
    <div class="tool-panel-header">
      <h2 id="img-out-label">Generated Base64 outputs</h2>
    </div>
    <div class="tool-output-stack">
      <div class="tool-output-card">
        <div class="tool-panel-header"><label for="out-raw-base64">Raw Base64</label><button type="button" class="tool-secondary-btn" data-copy-target="out-raw-base64" disabled>Copy</button></div>
        <textarea id="out-raw-base64" class="tool-textarea compact" readonly placeholder="iVBORw0KGgo..."></textarea>
      </div>
      <div class="tool-output-card">
        <div class="tool-panel-header"><label for="out-data-url">Data URL</label><button type="button" class="tool-secondary-btn" data-copy-target="out-data-url" disabled>Copy</button></div>
        <textarea id="out-data-url" class="tool-textarea compact" readonly placeholder="data:image/png;base64,..."></textarea>
      </div>
      <div class="tool-output-card">
        <div class="tool-panel-header"><label for="out-html-tag">HTML &lt;img&gt; tag</label><button type="button" class="tool-secondary-btn" data-copy-target="out-html-tag" disabled>Copy</button></div>
        <textarea id="out-html-tag" class="tool-textarea compact" readonly placeholder="&lt;img src=&quot;data:image/png;base64,...&quot;&gt;"></textarea>
      </div>
      <div class="tool-output-card">
        <div class="tool-panel-header"><label for="out-css-bg">CSS background-image</label><button type="button" class="tool-secondary-btn" data-copy-target="out-css-bg" disabled>Copy</button></div>
        <textarea id="out-css-bg" class="tool-textarea compact" readonly placeholder="background-image: url(&quot;data:image/png;base64,...&quot;);"></textarea>
      </div>
    </div>
  </section>
</div>
<section class="tool-guide">
  <h2>When to encode an image as Base64</h2>
  <p>Base64 Data URLs let you embed small icons, logos, or inline email assets directly inside HTML, CSS, or JSON payloads without an extra HTTP request. Because Base64 increases byte size by roughly 33%, keep inline images small (typically under 10–30 KB) and serve larger photos as regular image files.</p>
  <h2>Frequently asked questions</h2>
  <details><summary>Why is the Base64 string larger than the original image file?</summary><p>Base64 encodes every 3 bytes of binary data into 4 ASCII characters, adding about 33% overhead plus optional padding characters.</p></details>
  <details><summary>Is my image uploaded to Decodex servers?</summary><p>No. Conversion uses the browser FileReader API locally on your device.</p></details>
  <p>Related: <a href="/base64-to-image.html">Base64 to Image Decoder →</a> · <a href="/articles/base64-file-size.html">Calculate Base64 file size overhead</a></p>
</section>`,
    },
    ko: {
      title: '이미지 Base64 변환 · Data URL, HTML, CSS 코드 생성 | 디코덱스',
      h1: '이미지 Base64 변환 (인코딩)',
      description: 'PNG, JPEG, WebP, GIF, SVG 이미지를 브라우저에서 바로 Base64 문자열, Data URL, HTML img 태그, CSS background-image 코드로 변환하세요.',
      eyebrow: '무료 온라인 이미지 BASE64 인코더',
      breadcrumb: '이미지 → Base64',
      body: `
<div class="tool-grid">
  <section class="tool-panel" aria-labelledby="img-up-label">
    <div class="tool-panel-header">
      <h2 id="img-up-label">이미지 파일 선택</h2>
    </div>
    <input class="sr-only" type="file" id="img-file-input" accept="image/*">
    <label class="tool-dropzone" id="img-dropzone" for="img-file-input">
      <strong>이미지를 끌어다 놓거나 클릭해 선택하세요</strong>
      <span>PNG, JPEG, WebP, GIF, SVG, ICO, BMP · 최대 25 MB · 서버 전송 없음</span>
    </label>
    <p id="tool-status" class="tool-status" role="status" aria-live="polite"></p>
    <div id="img-upload-meta" class="tool-meta" aria-live="polite"></div>
    <div class="image-preview-box">
      <img id="img-upload-preview" alt="선택한 이미지 미리보기" hidden>
      <p id="img-upload-empty" class="image-preview-empty">이미지를 선택하면 미리보기와 Base64 코드가 생성됩니다.</p>
    </div>
  </section>
  <section class="tool-panel" aria-labelledby="img-out-label">
    <div class="tool-panel-header">
      <h2 id="img-out-label">생성된 Base64 출력</h2>
    </div>
    <div class="tool-output-stack">
      <div class="tool-output-card">
        <div class="tool-panel-header"><label for="out-raw-base64">순수 Base64</label><button type="button" class="tool-secondary-btn" data-copy-target="out-raw-base64" disabled>복사</button></div>
        <textarea id="out-raw-base64" class="tool-textarea compact" readonly placeholder="iVBORw0KGgo..."></textarea>
      </div>
      <div class="tool-output-card">
        <div class="tool-panel-header"><label for="out-data-url">Data URL</label><button type="button" class="tool-secondary-btn" data-copy-target="out-data-url" disabled>복사</button></div>
        <textarea id="out-data-url" class="tool-textarea compact" readonly placeholder="data:image/png;base64,..."></textarea>
      </div>
      <div class="tool-output-card">
        <div class="tool-panel-header"><label for="out-html-tag">HTML &lt;img&gt; 태그</label><button type="button" class="tool-secondary-btn" data-copy-target="out-html-tag" disabled>복사</button></div>
        <textarea id="out-html-tag" class="tool-textarea compact" readonly placeholder="&lt;img src=&quot;data:image/png;base64,...&quot;&gt;"></textarea>
      </div>
      <div class="tool-output-card">
        <div class="tool-panel-header"><label for="out-css-bg">CSS background-image</label><button type="button" class="tool-secondary-btn" data-copy-target="out-css-bg" disabled>복사</button></div>
        <textarea id="out-css-bg" class="tool-textarea compact" readonly placeholder="background-image: url(&quot;data:image/png;base64,...&quot;);"></textarea>
      </div>
    </div>
  </section>
</div>
<section class="tool-guide">
  <h2>이미지를 Base64로 변환해 쓰는 경우</h2>
  <p>작은 아이콘, 파비콘, 이메일 인라인 이미지, JSON API 페이로드에 이미지를 직접 포함할 때 Base64 Data URL을 사용하면 추가 HTTP 요청을 줄일 수 있습니다. 다만 Base64 인코딩 시 용량이 약 33% 늘어나므로 대용량 사진보다는 수 KB~수십 KB 이하의 작은 리소스에 적합합니다.</p>
  <h2>자주 묻는 질문</h2>
  <details><summary>원본 이미지보다 Base64 문자열 크기가 커지는 이유는 무엇인가요?</summary><p>Base64는 바이너리 3바이트를 ASCII 문자 4개로 표현하기 때문에 원본 대비 약 33% 크기가 증가합니다.</p></details>
  <details><summary>선택한 이미지가 외부 서버에 업로드되나요?</summary><p>아니요. 브라우저의 FileReader API를 사용해 내 기기 안에서만 변환됩니다.</p></details>
  <p>관련 도구: <a href="/ko/base64-to-image.html">Base64 → 이미지 복원 →</a> · <a href="/ko/articles/base64-file-size.html">Base64 파일 용량 증가 계산하기</a></p>
</section>`,
    },
  },
  'jwt-decoder.html': {
    toolAttr: 'jwt-decoder',
    script: '/jwt-tool.js',
    en: {
      title: 'JWT Decoder Online · Inspect Header, Payload & Claims | Decodex',
      h1: 'JWT Decoder Online',
      description: 'Decode JSON Web Tokens (JWT) locally in your browser. Inspect Base64URL header, payload claims, expiration time (exp), and issued-at timestamps without sending tokens to a server.',
      eyebrow: 'FREE LOCAL JWT INSPECTOR',
      breadcrumb: 'JWT Decoder',
      body: `
<div class="tool-grid">
  <section class="tool-panel" aria-labelledby="jwt-in-label">
    <div class="tool-panel-header">
      <label id="jwt-in-label" for="jwt-input">Encoded JWT token</label>
      <div class="tool-button-row">
        <button type="button" id="jwt-sample-btn" class="tool-secondary-btn">Try sample JWT</button>
        <button type="button" id="jwt-clear-btn" class="tool-secondary-btn">Clear</button>
      </div>
    </div>
    <textarea id="jwt-input" class="tool-textarea" placeholder="Paste a JWT (eyJhbGciOi...header.payload.signature) or Bearer token" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
    <p id="tool-status" class="tool-status" role="status" aria-live="polite"></p>
    <div id="jwt-badges" class="tool-meta" aria-live="polite"></div>
    <p class="tool-notice"><strong>Local decoding only:</strong> Your token is decoded in your browser and never sent to a server. Decoding reads the Base64URL header and payload; it does not verify the cryptographic signature.</p>
  </section>
  <section class="tool-panel" aria-labelledby="jwt-out-label">
    <div class="tool-panel-header">
      <h2 id="jwt-out-label">Decoded JWT</h2>
    </div>
    <div class="tool-output-stack">
      <div class="tool-output-card">
        <div class="tool-panel-header"><h2>Header (Algorithm &amp; Token Type)</h2><button type="button" class="tool-secondary-btn" data-copy-pre="jwt-header-out" disabled>Copy</button></div>
        <pre id="jwt-header-out" class="tool-code-block">{}</pre>
      </div>
      <div class="tool-output-card">
        <div class="tool-panel-header"><h2>Payload (Claims &amp; Data)</h2><button type="button" class="tool-secondary-btn" data-copy-pre="jwt-payload-out" disabled>Copy</button></div>
        <pre id="jwt-payload-out" class="tool-code-block">{}</pre>
        <table id="jwt-claims-table" class="jwt-claims-table" hidden></table>
      </div>
      <div class="tool-output-card">
        <div class="tool-panel-header"><h2>Signature (Base64URL)</h2><button type="button" class="tool-secondary-btn" data-copy-pre="jwt-signature-out" disabled>Copy</button></div>
        <pre id="jwt-signature-out" class="tool-code-block"></pre>
      </div>
    </div>
  </section>
</div>
<section class="tool-guide">
  <h2>How JWT decoding uses Base64URL</h2>
  <p>A JSON Web Token (JWT) consists of three dot-separated segments: <code>Header.Payload.Signature</code>. The Header and Payload are JSON objects encoded with <strong>Base64URL</strong> (using <code>-</code> and <code>_</code> instead of <code>+</code> and <code>/</code>, with <code>=</code> padding omitted). Because Base64URL is encoding rather than encryption, anyone holding the token can decode and read the claims.</p>
  <h2>Frequently asked questions</h2>
  <details><summary>Is it safe to paste a JWT here?</summary><p>Decodex decodes tokens strictly inside your browser without sending them to a server. Even so, avoid pasting live production secrets or active admin tokens into any browser tool when a test token will do.</p></details>
  <details><summary>Does this tool verify the JWT signature?</summary><p>No. Signature verification requires your server secret or public key (JWKS) and must be performed on the backend before trusting any claim.</p></details>
  <details><summary>Why can I paste a token starting with Bearer?</summary><p>If you copy an <code>Authorization: Bearer eyJ...</code> header value, Decodex automatically strips the leading <code>Bearer </code> prefix before decoding.</p></details>
  <p>Related: <a href="/base64url.html">Base64 vs Base64URL explained →</a> · <a href="/">Base64 &amp; Base64URL Decoder →</a></p>
</section>`,
    },
    ko: {
      title: 'JWT 디코더 · 토큰 헤더, 페이로드, 만료시간(exp) 확인 | 디코덱스',
      h1: 'JWT 디코더 (온라인 토큰 해석)',
      description: 'JSON Web Token(JWT)을 서버 전송 없이 브라우저에서 바로 디코딩하세요. Base64URL 헤더·페이로드 JSON, 발급 시각(iat), 만료 여부(exp)를 즉시 확인할 수 있습니다.',
      eyebrow: '무료 로컬 JWT 토큰 분석 도구',
      breadcrumb: 'JWT 디코더',
      body: `
<div class="tool-grid">
  <section class="tool-panel" aria-labelledby="jwt-in-label">
    <div class="tool-panel-header">
      <label id="jwt-in-label" for="jwt-input">JWT 토큰 입력</label>
      <div class="tool-button-row">
        <button type="button" id="jwt-sample-btn" class="tool-secondary-btn">샘플 JWT 넣기</button>
        <button type="button" id="jwt-clear-btn" class="tool-secondary-btn">비우기</button>
      </div>
    </div>
    <textarea id="jwt-input" class="tool-textarea" placeholder="eyJhbGciOi... 형태의 JWT 또는 Bearer 토큰을 붙여넣으세요" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
    <p id="tool-status" class="tool-status" role="status" aria-live="polite"></p>
    <div id="jwt-badges" class="tool-meta" aria-live="polite"></div>
    <p class="tool-notice"><strong>로컬 디코딩 전용:</strong> 입력한 토큰은 브라우저 안에서만 해석되며 외부 서버로 전송되지 않습니다. Base64URL로 인코딩된 헤더와 페이로드를 읽기만 하며 서명(Signature) 검증은 수행하지 않습니다.</p>
  </section>
  <section class="tool-panel" aria-labelledby="jwt-out-label">
    <div class="tool-panel-header">
      <h2 id="jwt-out-label">디코딩 결과</h2>
    </div>
    <div class="tool-output-stack">
      <div class="tool-output-card">
        <div class="tool-panel-header"><h2>Header (알고리즘 · 토큰 유형)</h2><button type="button" class="tool-secondary-btn" data-copy-pre="jwt-header-out" disabled>복사</button></div>
        <pre id="jwt-header-out" class="tool-code-block">{}</pre>
      </div>
      <div class="tool-output-card">
        <div class="tool-panel-header"><h2>Payload (클레임 · 데이터)</h2><button type="button" class="tool-secondary-btn" data-copy-pre="jwt-payload-out" disabled>복사</button></div>
        <pre id="jwt-payload-out" class="tool-code-block">{}</pre>
        <table id="jwt-claims-table" class="jwt-claims-table" hidden></table>
      </div>
      <div class="tool-output-card">
        <div class="tool-panel-header"><h2>Signature (Base64URL 서명)</h2><button type="button" class="tool-secondary-btn" data-copy-pre="jwt-signature-out" disabled>복사</button></div>
        <pre id="jwt-signature-out" class="tool-code-block"></pre>
      </div>
    </div>
  </section>
</div>
<section class="tool-guide">
  <h2>JWT와 Base64URL의 관계</h2>
  <p>JWT(JSON Web Token)는 점(<code>.</code>)으로 구분된 <code>Header.Payload.Signature</code> 세 부분으로 구성됩니다. Header와 Payload는 JSON 문자열을 <strong>Base64URL</strong>(<code>+</code>, <code>/</code> 대신 <code>-</code>, <code>_</code>를 사용하고 패딩 <code>=</code>을 생략)로 인코딩한 값입니다. Base64URL은 암호화가 아니므로 토큰 문자열만 있으면 누구나 페이로드 내용을 읽을 수 있습니다.</p>
  <h2>자주 묻는 질문</h2>
  <details><summary>여기에 JWT 토큰을 붙여넣어도 안전한가요?</summary><p>디코덱스는 모든 해석을 사용자 브라우저 내부에서만 수행하고 서버로 전송하지 않습니다. 다만 실서비스 운영 토큰이나 민감한 관리자 토큰은 가급적 테스트 환경 토큰으로 확인하는 것을 권장합니다.</p></details>
  <details><summary>서명(Signature) 위변조 검증도 되나요?</summary><p>아니요. 서명 검증에는 서버의 비밀 키나 공개 키(JWKS)가 필요하므로 실제 인증·인가 검증은 반드시 백엔드에서 수행해야 합니다.</p></details>
  <details><summary>Bearer 접두어가 붙은 문자열도 그대로 붙여넣을 수 있나요?</summary><p>네. HTTP Authorization 헤더에서 복사한 <code>Bearer eyJ...</code> 형태를 그대로 붙여넣으면 앞의 <code>Bearer </code>를 자동으로 제거하고 해석합니다.</p></details>
  <p>관련 가이드: <a href="/ko/base64url.html">Base64와 Base64URL 차이 보기 →</a> · <a href="/ko/">Base64 · Base64URL 디코더 →</a></p>
</section>`,
    },
  },
};

function renderPage(file, lang) {
  const spec = specs[file];
  const copy = spec[lang];
  const ui = navText[lang];
  const prefix = lang === 'en' ? '/' : '/ko/';
  const route = prefix + file;
  const canonical = origin + route;
  const enUrl = origin + '/' + file;
  const koUrl = origin + '/ko/' + file;

  const breadcrumbs = [
    [lang === 'ko' ? '디코덱스' : 'Decodex', origin + prefix],
    [copy.breadcrumb, canonical],
  ];
  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: copy.h1,
      url: canonical,
      description: copy.description,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any',
      inLanguage: lang,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map(([name, item], i) => ({
        '@type': 'ListItem', position: i + 1, name, item,
      })),
    },
  ];

  const tabs = [
    [prefix, ui.tabDecode, false],
    [prefix + 'encode.html', ui.tabEncode, false],
    [prefix + 'base64-to-image.html', ui.tabB64Img, file === 'base64-to-image.html'],
    [prefix + 'image-to-base64.html', ui.tabImgB64, file === 'image-to-base64.html'],
    [prefix + 'jwt-decoder.html', ui.tabJwt, file === 'jwt-decoder.html'],
  ].map(([href, label, current]) =>
    `<a href="${href}"${current ? ' aria-current="page"' : ''}>${esc(label)}</a>`
  ).join('');

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${esc(copy.description)}">
  <title>${esc(copy.title)}</title>
  <link rel="canonical" href="${canonical}">
  <link rel="alternate" hreflang="en" href="${enUrl}">
  <link rel="alternate" hreflang="ko" href="${koUrl}">
  <link rel="alternate" hreflang="x-default" href="${enUrl}">
  <link rel="icon" href="https://decodex.fyi/favicon.ico" sizes="16x16 32x32 48x48 96x96">
  <link rel="icon" type="image/png" href="https://decodex.fyi/decodexFavicon.png" sizes="96x96">
  <meta name="color-scheme" content="light dark">
  <script src="/theme.js"></script>
  <link rel="stylesheet" href="/style.css">
  <link rel="stylesheet" href="/tools.css">
  <script src="/language.js" defer></script>
  <script src="${spec.script}" defer></script>
  <script src="/analytics-preferences.js" data-google-analytics></script>
  <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>
  <meta property="og:title" content="${esc(copy.title)}">
  <meta property="og:description" content="${esc(copy.description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Decodex">
  <meta property="og:image" content="https://decodex.fyi/decodexLogo.png">
  <meta property="og:image:width" content="2172">
  <meta property="og:image:height" content="724">
  <meta property="og:image:alt" content="Decodex">
</head>
<body data-lang="${lang}" data-tool="${spec.toolAttr}">
  <header class="header">
    <a class="brand" href="${prefix}"><img src="/decodexLogo.webp" alt="${esc(ui.brandAlt)}" width="480" height="160"></a>
    <nav class="site-navigation" aria-label="${esc(ui.navLabel)}"><a href="${prefix}">${esc(ui.decode)}</a><a href="${prefix}encode.html">${esc(ui.encode)}</a><a href="${prefix}guides.html">${esc(ui.guides)}</a></nav>
    <div class="header-tools">
      <button id="theme-toggle" class="theme-toggle" type="button" aria-label="${esc(ui.dark)}" aria-pressed="false" hidden><span class="theme-icon" aria-hidden="true">☀</span><span class="theme-label">${esc(ui.dark)}</span></button>
      <nav class="language-switch" aria-label="${esc(ui.langLabel)}"><details class="language-menu"><summary>🌐 ${esc(ui.langName)}</summary><div class="language-options"><a href="/${file}" lang="en" hreflang="en"${lang === 'en' ? ' aria-current="page"' : ''}>English</a><a href="/ko/${file}" lang="ko" hreflang="ko"${lang === 'ko' ? ' aria-current="page"' : ''}>한국어</a></div></details></nav>
    </div>
  </header>
  <main class="tool-page">
    <nav class="tool-breadcrumb" aria-label="Breadcrumb"><a href="${prefix}">Decodex</a> → <span>${esc(copy.breadcrumb)}</span></nav>
    <section class="intro">
      <p class="eyebrow">${esc(copy.eyebrow)}</p>
      <h1>${esc(copy.h1)}</h1>
      <p class="description">${esc(copy.description)}</p>
    </section>
    <nav class="tool-tabs" aria-label="${esc(ui.toolsLabel)}">${tabs}</nav>
    ${copy.body.trim()}
    <section class="other-tools" aria-labelledby="other-tools-title">
      <div>
        <h2 id="other-tools-title">${esc(ui.otherTitle)}</h2>
        <p>${esc(ui.otherBody)}</p>
      </div>
      <a class="other-tools-link" href="https://altomono.com/">${esc(ui.otherLink)} <span aria-hidden="true">↗</span></a>
    </section>
  </main>
  <footer><span>© Decodex</span><nav class="footer-links" aria-label="${esc(ui.footerLabel)}"><a href="${prefix}guides.html">${esc(ui.guides)}</a><a href="${prefix}about.html">${esc(ui.about)}</a><a href="${prefix}privacy.html">${esc(ui.privacy)}</a><a href="${prefix}contact.html">${esc(ui.contact)}</a></nav></footer>
</body>
</html>
`;
}

function buildSpecializedTools() {
  for (const file of toolRoutes) {
    for (const lang of languages) {
      const target = path.join(root, lang === 'en' ? file : path.join('ko', file));
      fs.writeFileSync(target, renderPage(file, lang));
    }
  }
  console.log(`Generated ${toolRoutes.length * languages.length} specialized tool pages (${toolRoutes.join(', ')}).`);
}

if (require.main === module) buildSpecializedTools();
module.exports = { toolRoutes, languages, buildSpecializedTools };
