// Each example appears below the second section in both editions.
module.exports = [
  {
    slug: 'data-url-to-base64', tool: 'decode', refs: ['dataURL', 'fileReader'],
    related: ['browser-file-preview', 'json-binary-field'],
    example: 'data:text/plain;charset=utf-8;base64,64iI\ndata:text/plain;charset=utf-8,%EB%88%88',
    ko: {
      title: 'Data URL(data:image;base64)에서 순수 Base64 문자열 추출하기',
      summary: 'data:로 시작하는 값에는 두 가지 표기법이 있습니다. 한 글자 ‘눈’을 두 방식으로 표현해 보고 디코더에 넣을 부분을 골라보세요.',
      sections: [
        ['첫 번째 쉼표를 찾으세요', '쉼표 앞에는 자료 형식과 매개변수가, 뒤에는 실제 내용이 옵니다. 앞부분 끝에 ;base64가 있으면 쉼표 뒤의 문자열을 Base64로 읽으세요. charset=utf-8은 복원한 바이트를 글자로 읽을 때 쓸 문자 인코딩입니다.'],
        ['같은 글자가 들어 있는 두 주소 비교하기', '첫 줄에서 64iI만 복사해 UTF-8 텍스트 디코더에 넣으면 눈이 나옵니다. 둘째 줄은 %EB, %88, %88이 각각 한 바이트를 나타냅니다. 이 줄은 퍼센트 인코딩을 풀고 UTF-8로 읽어야 같은 글자가 나옵니다.'],
        ['이미지라면 파일로 복원하세요', 'data:image/png;base64,로 시작하는 값은 전체를 텍스트 파일로 저장해 디코덱스 파일 디코더에 넣을 수 있습니다. API가 Base64 본문만 받는다면 첫 쉼표 뒤를 전달하세요. image/png 선언만으로 내용이 실제 PNG인지 판단할 수는 없습니다.'],
      ],
    },
    en: {
      title: 'Extract Base64 from a Data URL (data:image/png;base64)',
      summary: 'Two data URLs can carry the same text using entirely different syntax. Use the comma and the base64 marker to identify what to decode.',
      sections: [
        ['Read the header up to the first comma', 'The header carries the media type and any parameters. A final ;base64 marker tells you to Base64-decode the part after the comma. A charset parameter tells you how to read the resulting bytes as text. It makes no change to the Base64 alphabet.'],
        ['Decode one Korean character two ways', 'Copy 64iI from the first line into the UTF-8 text decoder to get 눈. In the second line, the three percent escapes stand for the bytes EB 88 88. Percent-decode those bytes and read them as UTF-8 to get the same character.'],
        ['Send the representation the receiver expects', 'For a PNG data URL, Decodex file decoding accepts the entire URL in a text file. For an API field that requires raw Base64, send only the part after the first comma. The image/png label comes from the producer. Check the restored file if its contents matter.'],
      ],
    },
  },
  {
    slug: 'base64-png-signature', tool: 'fileDecode', refs: ['png'], sampleFiles: true,
    related: ['file-round-trip-checksum', 'data-url-to-base64'],
    example: '89 50 4E 47 0D 0A 1A 0A\niVBORw0KGgo=',
    ko: {
      title: 'iVBORw0KGgo로 시작하는 Base64 PNG 확인 및 이미지 복원 방법',
      summary: 'PNG의 첫 8바이트를 읽고 8×8 샘플을 복원해 보세요. 서명은 맞지만 이미지가 열리지 않는 경우도 같은 샘플로 구분할 수 있습니다.',
      sections: [
        ['접두어보다 복원한 바이트를 보세요', 'PNG 파일은 정해진 8바이트 서명으로 시작합니다. 예시의 둘째 줄은 서명만 따로 인코딩한 값입니다. 완전한 PNG에서는 그다음 바이트까지 묶어서 인코딩하므로 이 줄 전체가 그대로 접두어가 되지는 않습니다.'],
        ['헤더 조각과 완전한 파일 비교하기', '아래 Base64 한 줄만 복원하면 정확히 8바이트가 나옵니다. 이미지 크기나 픽셀 정보는 없습니다. 이어서 샘플 Base64 텍스트 파일을 파일 디코더로 복원하세요. 완전한 샘플은 81바이트이며 열면 8×8 격자무늬가 보입니다.'],
        ['서명은 맞는데 이미지가 열리지 않을 때', 'PNG에는 서명 뒤에 IHDR, 이미지 데이터를 담는 IDAT, 끝을 표시하는 IEND 등의 청크가 필요합니다. 복사한 데이터의 앞부분이 맞아도 뒤가 잘렸을 수 있습니다. 원본을 받을 수 있다면 먼저 파일 크기와 해시를 대조하세요.'],
      ],
    },
    en: {
      title: 'Base64 Starting with iVBORw0KGgo: Verify and Decode PNG Signatures',
      summary: 'Compare the eight-byte PNG signature with a complete 8 × 8 image. Both have a recognizable start, but only one can display pixels.',
      sections: [
        ['Check the first eight decoded bytes', 'Every PNG begins with the signature below. The second line encodes just those eight bytes. In a complete file, the next byte shares the last Base64 group with the signature, so searching for the entire padded string in an image can miss a real PNG.'],
        ['Restore the signature and then the sample', 'Decoding the short value yields an eight-byte fragment with no dimensions or pixels. Download the sample Base64 text file below and run it through file decoding. The restored sample is 81 bytes long and displays an 8 × 8 checkerboard.'],
        ['Investigate an image that still will not open', 'After the signature, a PNG needs chunks including IHDR for image information, IDAT for image data and IEND at the end. A truncated copy can pass the signature check. Compare the full byte count and checksum with the source before changing the extension.'],
      ],
    },
  },
  {
    slug: 'base64-file-size', tool: 'fileEncode', refs: ['base64'], related: ['json-binary-field', 'base64-stream-chunks'],
    example: '4 × ceil(81 / 3) = 108\n4 × ceil(750,000 / 3) = 1,000,000\n4 × ceil(750,001 / 3) = 1,000,004',
    ko: {
      title: 'Base64 인코딩 용량 증가(+33%)와 1MB API 파일 크기 한도 계산',
      summary: '줄바꿈 없는 표준 Base64의 정확한 길이를 계산하고, API의 1,000,000바이트 제한에서 원본 파일 한도를 구해 보세요.',
      sections: [
        ['먼저 제한이 적용되는 위치를 확인하세요', '같은 1 MB라도 원본 파일 제한인지, Base64 필드 제한인지, HTTP 요청 전체 제한인지에 따라 보낼 수 있는 양이 달라집니다. 여기서는 한도를 1,000,000바이트로 두고, 패딩을 포함한 Base64를 UTF-8로 보낸다고 가정합니다. 이때 Base64 문자 하나가 1바이트입니다.'],
        ['3바이트씩 올림해서 4를 곱하세요', '원본이 n바이트이면 Base64 길이는 4 × ceil(n / 3)입니다. 디코덱스의 81바이트 PNG 샘플은 108자가 됩니다. 필드 값 자체에만 한도가 걸린다면 750,000바이트 파일은 꼭 맞고, 원본을 1바이트 늘리는 순간 전송 길이는 4바이트 증가합니다.'],
        ['요청 전체 제한이라면 포장 비용을 빼세요', 'JSON의 키, 따옴표, 중괄호와 data URL 접두어도 전송 길이에 들어갑니다. 한도가 L바이트이고 고정 포장이 H바이트라면 원본 상한은 3 × floor((L − H) / 4)입니다. 다른 필드에 한글이 있으면 글자 수 대신 직렬화한 요청의 UTF-8 바이트 수로 H를 구하세요.'],
      ],
    },
    en: {
      title: 'Base64 Size Overhead (+33%): Calculate Max File Size for 1 MB Limits',
      summary: 'Calculate the exact padded length, then subtract any JSON or data URL overhead. A single extra input byte can take a request over the limit.',
      sections: [
        ['Identify what the limit actually measures', 'An original-file limit, a Base64-field limit and an HTTP body limit measure different quantities. Here the limit is 1,000,000 bytes and the payload uses padded standard Base64 without line breaks. Each Base64 character takes one byte when sent as UTF-8.'],
        ['Round up to groups of three bytes', 'For n input bytes, the encoded length is 4 × ceil(n / 3). The 81-byte Decodex sample PNG becomes 108 characters. A 750,000-byte file fills the example field exactly. One additional input byte starts an entirely new four-character group.'],
        ['Budget separately for the envelope', 'If the limit applies to the whole body, count the JSON keys, quotes, braces and any data URL prefix. With limit L and fixed overhead H measured in bytes, at most 3 × floor((L − H) / 4) input bytes fit. Measure the serialized UTF-8 envelope when filenames or metadata contain non-ASCII characters.'],
      ],
    },
  },
  {
    slug: 'file-round-trip-checksum', tool: 'fileDecode', refs: ['pythonHash'], sampleFiles: true,
    related: ['base64-png-signature', 'terminal-base64-files'],
    example: ['from pathlib import Path', 'from hashlib import sha256', 'for name in ("sample-grid.png", "restored.png"):', '    data = Path(name).read_bytes()', '    print(name, len(data), sha256(data).hexdigest())'].join('\n'),
    ko: {
      title: 'Base64로 복원한 파일이 원본과 같은지 SHA-256으로 확인하기',
      summary: '원본 PNG와 복원본의 길이와 SHA-256을 나란히 출력합니다. 파일명이나 미리보기가 같아도 놓칠 수 있는 바이트 차이를 찾아보세요.',
      sections: [
        ['비교할 두 파일을 준비하세요', '아래에서 원본 PNG와 Base64 텍스트를 받으세요. 텍스트 파일은 디코덱스 파일 디코더로 복원한 뒤 restored.png라는 이름으로 원본 옆에 저장합니다. 그래야 다운로드가 같은 이름에 번호를 붙였을 때도 어떤 파일을 비교하는지 분명합니다.'],
        ['PNG 두 개의 바이트를 직접 읽으세요', '두 파일이 있는 폴더에서 아래 Python 코드를 실행하세요. 각 줄은 파일명, 바이트 수, SHA-256 순서입니다. 이 샘플에서는 양쪽 모두 81바이트이고 해시가 770b5f0399029e2b88b5421d1ac2a7ef375d8dcce3c97bc956200367d750d0dc로 나옵니다.'],
        ['비교 결과가 다를 때 확인할 것', '한쪽 길이가 108바이트 근처라면 PNG 대신 Base64 텍스트 파일을 읽었는지 확인하세요. 길이가 같아도 해시가 다르면 내용에 차이가 있습니다. 개행을 추가하거나 문자 인코딩을 바꾸지 말고 원본 바이트에서 다시 변환하세요.'],
      ],
    },
    en: {
      title: 'Verify a Base64 file round trip with SHA-256',
      summary: 'Compare the original and restored PNG by byte count and digest. An identical filename or thumbnail can hide a difference in the underlying files.',
      sections: [
        ['Set aside two separate files', 'Download the original PNG and its Base64 text below. Run the text file through Decodex file decoding and save the download as restored.png next to the original. Separate names make it easy to tell which copy you tested even if your browser adds a download suffix.'],
        ['Read both PNGs as bytes', 'Run this Python snippet in the directory containing the pair. Each row shows the name, length and SHA-256. For this fixture both lengths are 81 and both digests are 770b5f0399029e2b88b5421d1ac2a7ef375d8dcce3c97bc956200367d750d0dc.'],
        ['Interpret a difference', 'A length near 108 suggests that you may have hashed the Base64 text itself. Matching lengths with different digests indicate that some bytes differ. Restart from the original file bytes and keep them out of text editors that can change line endings or character encoding.'],
      ],
    },
  },
  {
    slug: 'gzip-inside-base64', tool: 'fileDecode', refs: ['gzip', 'pythonGzip'], related: ['base64-png-signature', 'python-base64-bytes'],
    example: ['import base64, gzip', 'value = "H4sIAAAAAAAC//P35gIAP2zfdwMAAAA="', 'packed = base64.b64decode(value, validate=True)', 'print(packed[:3].hex(), len(packed))', 'print(repr(gzip.decompress(packed)))'].join('\n'),
    ko: {
      title: 'H4sI로 시작하는 Base64 디코딩: gzip 압축 해제하고 원문 읽기',
      summary: 'Base64를 한 번 풀었는데 텍스트가 깨진다면 압축 데이터일 수 있습니다. 23바이트짜리 gzip 예제로 원문 OK와 마지막 줄바꿈을 복원합니다.',
      sections: [
        ['생성 순서의 역순으로 읽으세요', '이 예제는 원문을 UTF-8로 저장하고 gzip으로 압축한 뒤 Base64로 바꾼 값입니다. 복원할 때는 Base64 디코딩, gzip 해제, 문자 해석 순서입니다. 첫 단계에서 문자 인코딩을 여러 번 바꿔도 압축된 내용은 읽을 수 없습니다.'],
        ['압축 헤더와 해제 결과 확인하기', '아래 코드를 Python에서 실행하면 첫 줄에 1f8b08 23이 나옵니다. 1f 8b는 gzip 식별자이고 08은 DEFLATE 방식을 뜻합니다. 둘째 줄의 바이트 문자열에는 OK 다음에 줄바꿈 한 개가 있습니다.'],
        ['원래 포장 형식이 맞는지 확인하세요', '처음 세 바이트만 일치해도 나머지 압축 데이터가 잘려 있을 수 있습니다. 압축 해제 단계에서 오류가 나면 발신 측의 전체 길이와 비교하세요. 반대로 첫 디코딩에서 이미 평문이 나왔다면 그 데이터의 생성 과정에 gzip 단계가 있었는지부터 확인하세요.'],
      ],
    },
    en: {
      title: 'Base64 Starting with H4sI: Decode and Decompress Gzip Data',
      summary: 'A successful Base64 decode can produce compressed data. Follow a 23-byte gzip member all the way back to the text OK and its final newline.',
      sections: [
        ['Reverse the operations in order', 'This sample started as UTF-8 text, was compressed with gzip, then encoded in Base64. Restore the bytes, decompress them and only then read the text. Switching character encodings while the payload is still compressed will not reveal the message.'],
        ['Inspect the header and the actual result', 'Run the Python snippet. Its first line prints 1f8b08 23. The first two bytes identify gzip and 08 selects DEFLATE compression. The second line prints a byte string with OK followed by a single newline. Using repr makes that final byte visible.'],
        ['Identify which step failed', 'A matching header can survive truncation. If Base64 decoding succeeds but decompression fails, compare the transmitted length with the source. If you already have plain text after the first step, check whether the producer applied compression before attempting another transformation.'],
      ],
    },
  },
];
