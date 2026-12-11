# Decodex

**Decodex** ([decodex.fyi](https://decodex.fyi/)) is a privacy-first suite of browser-based encoding and decoding tools for developers. All text, image, PDF, JWT, URL, and Hex conversions run locally in your browser without uploading data to a server.

[Open Decodex](https://decodex.fyi/) · [한국어 도구](https://decodex.fyi/ko/) · [Practical guides](https://decodex.fyi/guides.html) · [실전 가이드](https://decodex.fyi/ko/guides.html)

디코덱스([decodex.fyi/ko/](https://decodex.fyi/ko/))는 Base64·Base64URL, 이미지·PDF 변환, JWT 디코딩, URL 인코딩, Hex 변환을 서버 전송 없이 브라우저에서 바로 처리하는 무료 개발자 도구입니다.

## Online Tools

| Tool | English | 한국어 |
| --- | --- | --- |
| **Base64 & Base64URL Decoder** (36 charsets + 100 MB files) | [decodex.fyi](https://decodex.fyi/) | [Base64 디코딩](https://decodex.fyi/ko/) |
| **Base64 & Base64URL Encoder** | [Base64 Encoder](https://decodex.fyi/encode.html) | [Base64 인코딩](https://decodex.fyi/ko/encode.html) |
| **Base64 to Image** (PNG, JPEG, WebP, GIF, SVG preview) | [Base64 to Image](https://decodex.fyi/base64-to-image.html) | [Base64 → 이미지](https://decodex.fyi/ko/base64-to-image.html) |
| **Image to Base64** (Raw, Data URL, HTML `<img>`, CSS) | [Image to Base64](https://decodex.fyi/image-to-base64.html) | [이미지 → Base64](https://decodex.fyi/ko/image-to-base64.html) |
| **Base64 ↔ PDF Converter** (`%PDF-` check + preview) | [Base64 ↔ PDF](https://decodex.fyi/base64-to-pdf.html) | [Base64 ↔ PDF](https://decodex.fyi/ko/base64-to-pdf.html) |
| **JWT Decoder** (Header, Payload, `exp`/`iat` timestamps) | [JWT Decoder](https://decodex.fyi/jwt-decoder.html) | [JWT 디코더](https://decodex.fyi/ko/jwt-decoder.html) |
| **URL Encoder & Decoder** (`encodeURIComponent` + query parser) | [URL Encoder / Decoder](https://decodex.fyi/url-encoder-decoder.html) | [URL 인코더·디코더](https://decodex.fyi/ko/url-encoder-decoder.html) |
| **Hex ↔ Base64 Converter** (Raw bytes, `0x`/spaced hex) | [Hex ↔ Base64](https://decodex.fyi/hex-base64-converter.html) | [Hex ↔ Base64](https://decodex.fyi/ko/hex-base64-converter.html) |

## Key Features

- **100% client-side conversion**: Text, files, images, PDFs, and JWTs stay inside your browser memory.
- **36 character encodings**: Compare UTF-8, EUC-KR / CP949, Shift_JIS, GB18030, UTF-16LE/BE, and Windows code pages side by side.
- **Large file streaming**: Encode and restore binary files up to 100 MB (140 MB Base64 input) using Web Workers.
- **Isolated private mode**: Use the [private converter](https://decodex.fyi/private/) ([한국어](https://decodex.fyi/private/ko/)) with a strict `connect-src 'none'` CSP and zero analytics or ad scripts.
- **Reproducible Base64 guides**: 25+ worked examples covering UTF-8/CP949 mojibake, `iVBORw0KGgo` PNG headers, `H4sI` gzip payloads, `77u/` UTF-8 BOMs, Python/Node.js/Java/PowerShell recipes, and more.

For example, UTF-8 text `한글` encodes to `7ZWc6riA`, while CP949 encodes to `x9Gx2w==`. Paste either value into [Decodex](https://decodex.fyi/ko/) to inspect the exact bytes.

## Development

Decodex is built with static HTML, CSS, JavaScript, and Web Workers, packaged for Cloudflare Pages via Node.js build scripts.

```bash
npm ci
npm test
npm run build:pages
```

The production build is written to `dist/`. See [DEPLOYMENT.md](DEPLOYMENT.md) for the release and verification steps.
