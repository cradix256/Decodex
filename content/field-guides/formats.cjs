module.exports = [
  {
    slug: 'json-binary-field', tool: 'fileDecode', refs: ['json', 'nodeBuffer'], related: ['data-url-to-base64', 'base64-file-size'],
    example: ['const body = JSON.stringify({name: "swatch.bin", data: "AP9B"});', 'const record = JSON.parse(body);', 'const bytes = Buffer.from(record.data, "base64");', 'console.log(bytes.length, bytes.toString("hex"));'].join('\n'),
    ko: {
      title: 'JSON API로 받은 Base64 파일을 원본 바이트로 복원하기',
      summary: 'JSON 응답에서 파일명과 데이터 필드를 구분하고, 예제 AP9B를 00 FF 41 세 바이트로 복원합니다. 응답 본문 전체를 복사했을 때의 오류도 짚어봅니다.',
      sections: [
        ['응답 객체에서 파일 필드를 고르세요', 'JSON에는 파일 전용 자료형이 없어 API가 바이너리를 문자열 필드로 보내기도 합니다. 아래 예제에서 name은 파일명이고 data만 Base64입니다. 실제 API에서는 필드 이름과 표준 Base64 또는 Base64URL 중 어느 형식인지 문서를 먼저 확인하세요.'],
        ['문자열을 한 번 파싱하고 바이트를 복원하세요', '아래 Node.js 예제의 출력은 3 00ff41입니다. JSON.parse가 문자열 바깥의 따옴표와 JSON 이스케이프를 처리합니다. 웹에서 비교하려면 AP9B만 텍스트 파일에 저장한 뒤 파일 디코더에 넣으세요. FF는 단독으로 유효한 UTF-8 문자가 아니므로 텍스트 미리보기로 비교하기 어렵습니다.'],
        ['슬래시와 파일 이름 처리하기', 'JSON 원문에 이스케이프된 슬래시가 보이더라도 먼저 JSON 파서에 맡기세요. 응답 전체에서 역슬래시나 따옴표를 일괄 제거하면 다른 필드까지 바뀝니다. 파일명과 MIME 유형은 별도 메타데이터이므로 복원한 바이트와 따로 보관하세요.'],
      ],
    },
    en: {
      title: 'Decode a Base64 file field from a JSON API response',
      summary: 'Extract the file field, parse JSON escapes and restore the three bytes 00 FF 41. Keep the filename separate from the data you decode.',
      sections: [
        ['Locate the binary field in the response', 'JSON has no dedicated file type, so an API may represent bytes as a string. In this example, name holds the filename and data holds the Base64. Check the actual field contract for the key name and whether it uses standard Base64 or the URL-safe alphabet.'],
        ['Parse the JSON and restore the bytes', 'This Node.js example prints 3 00ff41. JSON.parse handles the surrounding quotes and JSON escapes. To compare with the website, save AP9B alone in a text file and use file decoding. Byte FF on its own is invalid UTF-8, making a text preview a poor comparison here.'],
        ['Preserve the other response fields', 'If the JSON source contains an escaped slash, parse the record before inspecting the value. Stripping quotes and backslashes from the whole response can alter unrelated fields. The filename and media type are metadata, so keep them separately when writing the decoded bytes.'],
      ],
    },
  },
  {
    slug: 'email-mime-base64', tool: 'fileDecode', refs: ['mime','multipart','pythonEmail'], related: ['base64-newline-lf-crlf', 'file-round-trip-checksum'],
    example: ['--sample', 'Content-Type: application/octet-stream', 'Content-Transfer-Encoding: base64', '', 'AAEC', '/v8=', '--sample--'].join('\n'),
    ko: {
      title: '이메일 원문에서 Base64 첨부파일만 추출하는 방법',
      summary: 'MIME 경계선과 헤더를 읽어 첨부파일 본문 두 줄을 골라냅니다. 복원한 5바이트에 원문 메일의 줄바꿈이 들어가는지도 확인하세요.',
      sections: [
        ['첨부파일에 해당하는 부분을 찾으세요', '메일의 원본 보기에서 multipart 메시지를 열면 각 부분이 boundary 값으로 구분됩니다. 예시는 boundary가 sample인 메시지의 한 부분입니다. 해당 부분의 Content-Transfer-Encoding이 base64인지 확인한 뒤, 헤더 다음 빈 줄을 찾으세요.'],
        ['빈 줄부터 다음 경계선 전까지만 복사하세요', '예시에서 필요한 줄은 AAEC와 /v8=입니다. 두 줄을 이은 AAEC/v8=를 복원하면 00 01 02 FE FF가 나옵니다. MIME Base64 본문은 한 줄이 최대 76자이며 더 짧게 접을 수도 있습니다. 여기에 쓰인 줄바꿈은 첨부파일 바이트에 들어가지 않습니다.'],
        ['첨부파일이 여러 개라면 파서를 쓰세요', '메일 전체에서 공백만 지운 뒤 디코딩하면 헤더의 영문자까지 본문으로 섞입니다. .eml을 프로그램으로 처리할 때는 Python의 email 파서로 각 MIME 부분을 순회하고 해당 첨부 부분의 get_payload(decode=True)로 바이트를 얻으세요.'],
      ],
    },
    en: {
      title: 'Extract a Base64 attachment from a MIME email',
      summary: 'Read the headers and boundaries of a small MIME part, select the two body lines and verify that they restore exactly five attachment bytes.',
      sections: [
        ['Locate the correct MIME part', 'In the raw source of a multipart email, a boundary separates the message parts. The example below is one part from a message whose boundary parameter is sample. Check the transfer encoding of that part and locate the blank line following its headers.'],
        ['Copy only the attachment body', 'Select AAEC and /v8= from the example. The combined value AAEC/v8= restores 00 01 02 FE FF. MIME Base64 lines have a maximum length of 76 characters and can be shorter. These formatting line breaks do not become bytes in the restored attachment.'],
        ['Use a MIME parser for multiple attachments', 'Removing whitespace from an entire email mixes letters from headers into the payload. For an .eml file, use a MIME parser to walk the parts. In Python, call get_payload(decode=True) on the leaf attachment part to obtain its transfer-decoded bytes.'],
      ],
    },
  },
  {
    slug: 'hex-versus-base64', tool: 'encode', refs: ['base64', 'nodeBuffer'], related: ['json-binary-field', 'node-buffer-view'],
    bytes: [['0x00 0xFF 0x41', '00ff41'], ['"00ff41" · ASCII', '303066663431']],
    ko: {
      title: '16진수를 Base64로 바꿀 때 문자열과 바이트 구분하기',
      summary: '00ff41을 변환할 때 AP9B와 MDBmZjQx가 모두 나올 수 있습니다. 수신 시스템이 원하는 쪽을 입력 길이로 판단해 보세요.',
      sections: [
        ['16진수가 적힌 종이와 실제 데이터를 구분하세요', '16진수로 표시한 바이트는 두 자리당 1바이트입니다. 00ff41은 00, FF, 41 세 바이트를 나타낼 수 있습니다. 반면 텍스트 입력창에 그대로 입력하면 숫자와 알파벳 여섯 글자가 UTF-8로 변환됩니다.'],
        ['각 입력의 길이와 결과 비교하기', '첫 행은 16진수를 해석한 값이고 둘째 행은 문자 그대로의 값입니다. Node.js에서는 Buffer.from("00ff41", "hex").toString("base64")로 첫 행을 얻습니다. 디코덱스 텍스트 인코더에 00ff41을 입력하면 둘째 행이 나옵니다.'],
        ['프로토콜에서 기대하는 길이로 확인하세요', '장비 문서에 3바이트 필드라고 쓰여 있다면 복원 결과가 정확히 3바이트인지 확인하세요. 직접 hex 입력기를 만들 때는 두 자리씩 짝을 이루는지와 모든 문자가 0–9, A–F 범위인지 먼저 검사하세요. 일부 라이브러리는 잘못된 부분 앞까지만 변환합니다.'],
      ],
    },
    en: {
      title: 'Convert hex to Base64 without encoding the hex digits as text',
      summary: 'The input 00ff41 can lead to AP9B or MDBmZjQx. Compare the two byte sequences and pick the one required by the receiving format.',
      sections: [
        ['Establish what the six digits represent', 'In hexadecimal notation, two digits describe one byte. The string 00ff41 can describe the three bytes 00, FF and 41. Typing the six digits into a text encoder instead supplies six ASCII characters, each with its own byte value.'],
        ['Compare both results side by side', 'The first row parses the hex notation. The second encodes the digits literally. In Node.js, Buffer.from("00ff41", "hex").toString("base64") produces the first row. Enter 00ff41 in the Decodex text encoder to reproduce the second.'],
        ['Check the protocol length', 'If the device specification calls for a three-byte field, verify the decoded length before sending it. Validate complete pairs and the allowed hex digits when implementing an input field. Some library functions stop at the first invalid pair and return a shorter result.'],
      ],
    },
  },
  {
    slug: 'base64-stream-chunks', tool: 'encode', refs: ['base64', 'python64'], related: ['base64-file-size', 'node-buffer-view'],
    example: ['import base64', 'def encode_chunks(chunks):', '    carry = b""', '    for chunk in chunks:', '        block = carry + chunk', '        end = (len(block) // 3) * 3', '        yield base64.b64encode(block[:end])', '        carry = block[end:]', '    yield base64.b64encode(carry)', '', 'print(b"".join(encode_chunks([b"A", b"BCD"])).decode("ascii"))'].join('\n'),
    ko: {
      title: '파일 조각마다 Base64로 바꿔 이어 붙이면 왜 깨질까?',
      summary: 'A와 BCD를 따로 인코딩하면 중간에 ==가 생깁니다. 남은 바이트를 다음 조각으로 넘겨 파일 전체와 같은 결과를 만드는 방법입니다.',
      sections: [
        ['조각 경계와 Base64 경계가 어긋나는 경우', 'ABCD 전체의 인코딩 결과는 QUJDRA==입니다. 그런데 A만 인코딩하면 QQ==, BCD는 QkNE입니다. 이를 이어 붙인 QQ==QkNE는 단일 표준 Base64 값으로 읽을 수 없습니다. 중간 패딩을 삭제해도 이미 다른 비트 경계로 묶인 데이터는 복구되지 않습니다.'],
        ['완성된 3바이트 묶음만 출력하세요', '아래 Python 함수는 한 조각 처리 후 남은 0~2바이트를 carry에 보관합니다. 다음 조각이 들어오면 앞에 붙여 다시 3바이트 단위로 나누고, 마지막 조각까지 끝난 시점에 한 번만 나머지를 인코딩합니다. 예제 출력은 QUJDRA==입니다.'],
        ['파일에 적용할 때 검증할 경계값', '작은 파일을 1, 2, 3, 4바이트 단위로 각각 잘라 전체 인코딩 결과와 비교하세요. 빈 조각, 마지막에 1바이트가 남는 경우와 2바이트가 남는 경우도 포함하세요. 큰 파일에서는 예제 마지막 줄의 join 대신 산출된 조각을 차례대로 출력 스트림에 기록하면 됩니다.'],
      ],
    },
    en: {
      title: 'How to Base64-encode a file in chunks without padding in the middle',
      summary: 'Encode A and BCD independently and the joined result breaks. Carry up to two leftover bytes forward to match the whole-file encoding.',
      sections: [
        ['Reproduce the boundary error', 'ABCD encodes to QUJDRA== as one input. Separately, A yields QQ== and BCD yields QkNE. The joined QQ==QkNE cannot be read as a single standard Base64 value. Deleting its internal padding still leaves the groups aligned to different bits.'],
        ['Emit only complete groups of three', 'This Python generator keeps zero, one or two leftover bytes after each chunk. It prepends them to the next chunk and encodes only full three-byte groups. After the input ends, it encodes the final remainder once. The example prints QUJDRA==.'],
        ['Test the boundaries of your stream', 'Split a small file at one-, two-, three- and four-byte intervals and compare the results with whole-file encoding. Include empty chunks and final remainders of one and two bytes. For a large file, send yielded pieces directly to an output stream instead of joining them in memory.'],
      ],
    },
  },
  {
    slug: 'browser-file-preview', tool: 'fileEncode', refs: ['fileReader', 'blob'], related: ['data-url-to-base64', 'json-binary-field'],
    example: ['const file = new Blob([Uint8Array.of(0, 255, 65)], {type: "application/octet-stream"});', 'const reader = new FileReader();', 'reader.addEventListener("load", () => console.log(reader.result));', 'reader.readAsDataURL(file);', 'file.arrayBuffer().then(buffer => console.log(Array.from(new Uint8Array(buffer))));'].join('\n'),
    ko: {
      title: '브라우저에서 파일을 읽는 readAsDataURL과 arrayBuffer의 차이',
      summary: '이미지 미리보기용 문자열과 파일 업로드용 바이트는 용도가 다릅니다. 00 FF 41로 만든 Blob을 두 API에 넣어 반환값을 확인하세요.',
      sections: [
        ['결과를 어디에 쓸지 정하세요', '이미지의 src에 넣을 문자열이 필요하면 FileReader.readAsDataURL()이 미디어 유형과 데이터를 함께 담아 줍니다. 파일의 일부를 비교하거나 체크섬을 계산하려면 Blob.arrayBuffer()로 바이트를 읽으세요. 파일 선택기의 File도 Blob의 메서드를 쓸 수 있습니다.'],
        ['브라우저 콘솔에서 같은 Blob 읽기', '아래 예제는 파일 선택 없이 실행할 수 있습니다. 한 작업은 data:application/octet-stream;base64,AP9B를, 다른 작업은 [0, 255, 65]를 출력합니다. 두 작업은 비동기이므로 출력 순서는 달라질 수 있습니다.'],
        ['미리보기는 되는데 API 저장이 실패한다면', 'API가 raw Base64를 요구하면 load 이벤트에서 받은 data URL의 첫 쉼표 뒤인 AP9B를 보내세요. 바이너리 업로드를 받는 엔드포인트라면 사양에 맞춰 File이나 Blob 자체를 보낼 수 있습니다. Base64가 필요한지는 업로드 계약에서 결정됩니다.'],
      ],
    },
    en: {
      title: 'FileReader.readAsDataURL or Blob.arrayBuffer for a browser file?',
      summary: 'Read one three-byte Blob through both browser APIs. See exactly which result suits an image preview, a checksum or a Base64 JSON field.',
      sections: [
        ['Start with the consumer of the result', 'For an image src, FileReader.readAsDataURL() supplies both the media type and the encoded data in a string. For inspecting bytes or computing a checksum, Blob.arrayBuffer() gives you binary storage. A File supplied by a file picker supports the Blob methods too.'],
        ['Read one Blob in the browser console', 'This example creates its own file contents. One operation prints data:application/octet-stream;base64,AP9B and the other prints [0, 255, 65]. Both reads are asynchronous, so do not rely on the order in which the messages appear.'],
        ['Match the upload field', 'For an API expecting raw Base64, take AP9B after the first comma in the data URL once the load event fires. An endpoint accepting binary uploads may accept the File or Blob directly. Read the upload contract before converting a preview string into a request body.'],
      ],
    },
  },
];
