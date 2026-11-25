# Decodex

Decodex is a browser-based Base64 and Base64URL encoder and decoder for text and files. Conversions run locally in your browser. You can switch character encodings for text from different systems, including UTF-8, EUC-KR / CP949, and Shift_JIS.

[Open Decodex](https://decodex.fyi/) · [한국어 도구](https://decodex.fyi/ko/) · [Practical guides](https://decodex.fyi/guides.html)

디코덱스는 텍스트와 파일을 브라우저에서 Base64로 변환하는 도구입니다. 한글이 깨질 때 UTF-8과 CP949를 비교하거나 Base64로 받은 이미지와 문서를 원본 파일로 복원할 수 있습니다.

## Features

- Encode and decode text using Base64 or Base64URL, with automatic conversion and a copy button.
- Convert files up to 100 MB. The decoder accepts Base64 text files up to 140 MB and can restore files up to 100 MB.
- Use the [private converter](https://decodex.fyi/private/) for a conversion page that loads no advertising or analytics scripts. [한국어 비공개 변환기](https://decodex.fyi/private/ko/)
- Explore worked examples for garbled text, padding errors, file recovery, and API payloads. [실전 가이드](https://decodex.fyi/ko/guides.html)

For example, UTF-8 text `한글` encodes to `7ZWc6riA`. Paste that value into the decoder and select UTF-8 to recover the original text.

## Development

Decodex uses HTML, CSS, JavaScript, and Web Workers. Node.js scripts generate the localized pages and package the static site for Cloudflare Pages.

```bash
npm ci
npm test
npm run build:pages
```

The production build is written to `dist/`. See [DEPLOYMENT.md](DEPLOYMENT.md) for the release and verification steps.
