module.exports = [
  {
    slug: 'python-base64-bytes', tool: 'decode', refs: ['python64', 'pythonBytes'], related: ['gzip-inside-base64', 'json-binary-field'],
    example: ['import base64', 'from binascii import Error', 'word = "눈"', 'value = base64.b64encode(word.encode("utf-8")).decode("ascii")', 'print(value)', 'print(base64.b64decode(value, validate=True).decode("utf-8"))', 'try:', '    base64.b64decode("64!iI", validate=True)', 'except Error:', '    print("invalid Base64")'].join('\n'),
    ko: {
      title: 'Python Base64 인코딩·디코딩: 한글(UTF-8) 변환과 binascii.Error 해결',
      summary: 'b64encode에 str을 넣으면 왜 실패하는지 ‘눈’ 한 글자로 확인합니다. Base64 형식 오류와 UTF-8 해석 오류도 서로 다른 단계에서 잡아보세요.',
      sections: [
        ['str에서 bytes로 바꾸는 위치', 'Python의 b64encode는 바이트를 받습니다. 눈이라는 문자열은 먼저 UTF-8로 인코딩하세요. 반환되는 Base64도 bytes이므로 JSON에 넣을 때는 ASCII로 디코딩해 일반 문자열로 바꾸면 됩니다. b 접두어가 보이는 bytes의 출력 표현을 그대로 전송하면 따옴표까지 섞입니다.'],
        ['정상 입력과 한 글자 틀린 입력 비교하기', '아래 코드는 64iI, 눈, invalid Base64를 차례대로 출력합니다. 이 예제의 계약은 줄바꿈 없는 표준 Base64이므로 validate=True를 사용합니다. 이렇게 하면 중간에 들어간 느낌표가 조용히 무시되는 것을 막을 수 있습니다.'],
        ['어느 단계에서 예외가 났는지 보세요', 'binascii.Error는 Base64 입력 형식을 확인할 단서입니다. 복원한 뒤 .decode("utf-8")에서 UnicodeDecodeError가 나면 바이트는 얻었고 문자 해석이 실패한 것입니다. 파일이면 그 바이트를 Path.write_bytes로 저장하고, 텍스트이면 원래 문자 인코딩을 확인하세요.'],
      ],
    },
    en: {
      title: 'Python Base64 Encode & Decode: UTF-8 Text, Bytes, and binascii.Error',
      summary: 'Round-trip the Korean character 눈 and reject a single stray character. Distinguish a Base64 parsing error from a Unicode decoding failure.',
      sections: [
        ['Convert a Python str to bytes first', 'b64encode expects bytes. Encode the word as UTF-8, then convert the returned Base64 bytes to an ASCII string for JSON. Sending the printed representation of a bytes object can accidentally include its b prefix and quotes in the transmitted value.'],
        ['Compare valid input with one extra character', 'The snippet prints 64iI, 눈 and invalid Base64 in order. This field expects standard Base64 with no whitespace, so validate=True fits its contract. It prevents the inserted exclamation mark from being silently ignored.'],
        ['Handle failures at the right step', 'A binascii.Error points to a problem parsing the encoded input. A UnicodeDecodeError from the following UTF-8 conversion means the bytes were already restored. For a file, write those bytes with Path.write_bytes. For text, confirm the original encoding before trying to display it.'],
      ],
    },
  },
  {
    slug: 'node-buffer-view', tool: 'fileDecode', refs: ['nodeBuffer'], related: ['hex-versus-base64', 'base64-stream-chunks'],
    example: ['const packet = Uint8Array.of(170, 0, 255, 65, 187);', 'const payload = packet.subarray(1, 4);', 'const copy = Buffer.from(payload);', 'const view = Buffer.from(payload.buffer, payload.byteOffset, payload.byteLength);', 'console.log(copy.toString("base64"), view.toString("base64"));', 'console.log(Buffer.from(payload.buffer).length, copy.length);'].join('\n'),
    ko: {
      title: 'Node.js Buffer.from Base64 인코딩: Uint8Array subarray 버그 해결',
      summary: 'subarray로 3바이트를 골랐는데 5바이트가 인코딩되는 이유를 확인합니다. Buffer.from에서 복사와 원본 버퍼 공유를 구분하세요.',
      sections: [
        ['뷰가 가리키는 범위를 보세요', '패킷의 첫 바이트 AA와 마지막 BB는 테두리이고 가운데 00 FF 41만 보낼 데이터라고 가정하세요. subarray(1, 4)는 이 구간을 가리키는 뷰를 만듭니다. 뷰의 buffer 속성에는 여전히 패킷 전체의 ArrayBuffer가 들어 있습니다.'],
        ['복사할 때와 공유할 때의 코드 비교', '아래 예제에서 Buffer.from(payload)는 선택한 Uint8Array 바이트를 복사합니다. 오프셋과 길이를 함께 넘긴 호출은 같은 구간의 메모리를 공유합니다. 첫 출력은 AP9B AP9B이고 둘째 출력은 5 3입니다. buffer만 넘긴 호출의 길이가 더 깁니다.'],
        ['원본이 바뀔 수 있는 작업이라면', '코드를 실행한 직후 packet[1] = 1을 대입해 보세요. copy의 첫 바이트는 0으로 남고 view의 첫 바이트는 1이 됩니다. 큐에 넣었다가 나중에 인코딩한다면 원본이 그 사이 수정되는지 확인하고 복사 여부를 결정하세요.'],
      ],
    },
    en: {
      title: 'Node.js Buffer.from Base64 Encode: Fix Uint8Array subarray Slice Bugs',
      summary: 'A three-byte view can accidentally encode a five-byte backing buffer. Compare copying the view with sharing its exact byte offset and length.',
      sections: [
        ['Inspect the range described by the view', 'Imagine a five-byte packet with markers AA and BB around a three-byte payload 00 FF 41. Calling subarray(1, 4) creates a view over the payload. Its buffer property still refers to the ArrayBuffer for the complete packet.'],
        ['Compare a copy with a shared view', 'Buffer.from(payload) copies the bytes selected by this Uint8Array. Passing its backing buffer together with the offset and length shares that same range. The first log prints AP9B AP9B. The second prints 5 3 because the call using only payload.buffer spans the full packet.'],
        ['Account for later mutations', 'After running the snippet, set packet[1] = 1. The first byte of copy stays zero while the first byte of view becomes one. If encoding happens later from a queue, choose the copy or the shared view based on who might change the original bytes first.'],
      ],
    },
  },
  {
    slug: 'java-base64-decoders', tool: 'decode', refs: ['java64', 'mime'], related: ['email-mime-base64', 'json-binary-field'],
    example: ['import java.util.Base64;', 'import java.util.Arrays;', 'byte[] plain = Base64.getDecoder().decode("+/8=");', 'byte[] url = Base64.getUrlDecoder().decode("-_8");', 'byte[] mail = Base64.getMimeDecoder().decode("+/\\r\\n8=");', 'System.out.println(Arrays.equals(plain, url) && Arrays.equals(url, mail));', 'System.out.printf("%02X %02X%n", plain[0], plain[1]);'].join('\n'),
    ko: {
      title: 'Java Base64 디코딩: getDecoder, getUrlDecoder, getMimeDecoder 차이',
      summary: '같은 FB FF 두 바이트를 세 가지 방식으로 받는 JShell 예제입니다. API 파라미터와 줄바꿈된 메일 본문에 맞는 디코더를 골라보세요.',
      sections: [
        ['발신 측 포맷에 맞춰 메서드를 고르세요', 'java.util.Base64는 getDecoder(), getUrlDecoder(), getMimeDecoder()를 제공합니다. 표준형의 +와 /가 URL형에서는 -와 _가 됩니다. MIME형은 메일 본문처럼 줄을 나눈 입력을 읽을 수 있고 알파벳 밖의 다른 문자도 건너뜁니다.'],
        ['같은 byte 배열이 나오는지 비교하기', '아래 줄을 JShell에서 실행하세요. 표준형 +/8=, 패딩을 생략한 URL형 -_8, 줄이 나뉜 MIME형을 복원하면 첫 출력은 true이고 다음 줄은 FB FF입니다. 이 바이트들은 텍스트가 아니므로 new String으로 비교하면 원본 값이 가려질 수 있습니다.'],
        ['예외를 피하려고 MIME형으로 바꾸기 전에', '단일 줄 표준 Base64만 허용하는 API라면 잘못 들어온 문자를 놓치지 않도록 기본 디코더를 사용하세요. 반대로 메일은 MIME 헤더와 경계선을 파싱해 그 부분의 본문만 넘겨야 합니다. 헤더의 영문자는 유효한 Base64 문자라 MIME 디코더가 알아서 제거해 주지 않습니다.'],
      ],
    },
    en: {
      title: 'Java Base64 Decode: getDecoder vs getUrlDecoder vs getMimeDecoder',
      summary: 'Decode three representations of the bytes FB FF in JShell. Match the decoder to an API parameter, a standard field or a wrapped mail body.',
      sections: [
        ['Select a decoder from the sender’s format', 'java.util.Base64 supplies getDecoder(), getUrlDecoder() and getMimeDecoder(). The URL alphabet uses - and _ where the basic alphabet uses + and /. The MIME decoder accepts wrapped mail bodies and skips other characters outside its alphabet too.'],
        ['Compare the byte arrays in JShell', 'Run the lines below in JShell. Standard +/8=, unpadded URL-safe -_8 and the wrapped MIME value all yield the same two bytes. The first output is true and the next is FB FF. Comparing through new String can obscure the distinction because these bytes are binary.'],
        ['Keep strict fields strict', 'For a single-line basic Base64 field, use the basic decoder so unexpected characters remain visible as failures. For email, use a MIME parser to isolate the body first. Alphabetic characters in a header also belong to the Base64 alphabet, so the MIME decoder cannot remove headers for you.'],
      ],
    },
  },
  {
    slug: 'terminal-base64-files', tool: 'fileEncode', refs: ['gnu64'], sampleFiles: true,
    related: ['base64-newline-lf-crlf', 'file-round-trip-checksum'],
    example: ['# macOS', 'base64 -i sample-grid.png -o sample.b64', 'base64 -D -i sample.b64 -o restored.png', '', '# GNU/Linux (GNU coreutils)', 'base64 --wrap=0 sample-grid.png > sample.b64', 'base64 --decode sample.b64 > restored.png', '', '# macOS / Linux', 'cmp sample-grid.png restored.png && echo OK'].join('\n'),
    ko: {
      title: 'macOS·Linux 터미널 base64 명령어: 파일 인코딩·디코딩 옵션(-D, --wrap=0)',
      summary: '같은 PNG를 macOS 기본 base64와 GNU coreutils에서 각각 변환합니다. 운영체제별 옵션을 구분하고 cmp로 원본과 복원본을 대조하세요.',
      sections: [
        ['샘플을 빈 작업 폴더에 저장하세요', '아래 원본 PNG를 내려받아 sample-grid.png라는 이름으로 저장하세요. 파일을 터미널에 출력할 필요 없이 입력 파일을 명시하면 됩니다. 예제는 같은 폴더에 sample.b64와 restored.png를 쓰므로 기존 파일이 없는 폴더에서 실행하세요.'],
        ['운영체제에 맞는 한 쌍의 명령 실행하기', 'macOS 기본 도구는 -i와 -o로 경로를 지정하고 -D로 복원합니다. GNU에서는 --wrap=0이 긴 인코딩 결과의 줄바꿈을 끕니다. 아래에서 자신의 운영체제에 해당하는 두 줄을 실행한 뒤 마지막 cmp 명령을 실행하세요.'],
        ['OK가 보이면 비교가 끝났습니다', 'cmp가 두 파일을 바이트 단위로 비교해 같으면 뒤의 echo OK가 실행됩니다. 옵션 오류가 나면 PATH상 다른 base64가 먼저 선택됐는지 command -v base64로 확인하세요. 명령행에서 성공했는데 API만 실패한다면 한 줄 본문을 요구하는지 확인하세요.'],
      ],
    },
    en: {
      title: 'macOS & Linux base64 Command: Encode and Decode Files (-D, --wrap=0)',
      summary: 'Use native command flags for the same small PNG, then compare the original with the decoded file using cmp. No binary data needs to go to the terminal.',
      sections: [
        ['Put the sample in a fresh working directory', 'Download the original PNG below as sample-grid.png. Passing it as a file preserves every byte. Use an empty directory because the example writes sample.b64 and restored.png beside the original.'],
        ['Run the pair for your operating system', 'The macOS system tool uses -i and -o for paths and -D for decoding. GNU coreutils supports --wrap=0 to suppress wrapped lines in encoded output. Run the two lines for your implementation, then run the shared cmp command at the end.'],
        ['Read the comparison result', 'If the restored bytes match, cmp succeeds and the shell prints OK. If an option is rejected, use command -v base64 to see which executable your shell chose. If the local round trip works but an API rejects the result, check whether it expects a single-line field.'],
      ],
    },
  },
  {
    slug: 'powershell-base64-files', tool: 'fileDecode', refs: ['dotnet64','dotnetFile','psHash'], sampleFiles: true,
    related: ['file-round-trip-checksum', 'utf16-byte-order'],
    example: ['$src = (Resolve-Path ./sample-grid.png).Path', '$dst = Join-Path (Split-Path $src) restored.png', '$value = [Convert]::ToBase64String([IO.File]::ReadAllBytes($src))', '[IO.File]::WriteAllBytes($dst, [Convert]::FromBase64String($value))', '$value.Length', '(Get-FileHash $src -Algorithm SHA256).Hash -eq (Get-FileHash $dst -Algorithm SHA256).Hash'].join('\n'),
    ko: {
      title: 'PowerShell Base64 파일 인코딩·디코딩: ToBase64String과 FromBase64String',
      summary: 'ReadAllBytes와 WriteAllBytes로 PNG를 왕복 변환합니다. 108자라는 길이와 SHA-256 비교로 텍스트 변환이 끼어들지 않았는지 확인하세요.',
      sections: [
        ['파일을 문자열로 읽으면 생기는 문제', '이미지 바이트를 텍스트로 읽으면 문자 인코딩과 줄바꿈 처리에 따라 값이 바뀔 수 있습니다. PowerShell에서는 .NET의 ReadAllBytes로 원본을 byte 배열로 읽고 Convert.ToBase64String에 전달하세요. 텍스트 변환은 Base64 문자열을 만든 뒤에만 필요합니다.'],
        ['예제 PNG를 새 폴더에서 변환하세요', '원본 PNG를 현재 폴더에 두고 아래 코드를 실행하세요. Resolve-Path로 원본의 절대 경로를 얻은 다음 같은 폴더의 restored.png에 복원합니다. 이 이름의 파일이 있으면 덮어쓰므로 새 폴더를 사용하세요.'],
        ['길이와 해시를 함께 확인하세요', '81바이트 샘플의 Base64 길이는 108이고 두 해시를 비교한 결과는 True입니다. 이미 Base64가 담긴 텍스트 파일을 받은 경우 $value = Get-Content ./sample.b64 -Raw로 한 문자열을 읽은 뒤 FromBase64String과 WriteAllBytes를 적용하세요. 복원한 바이트를 Out-File에 보내면 텍스트 출력 경로를 다시 거치게 됩니다.'],
      ],
    },
    en: {
      title: 'PowerShell Base64 Encode & Decode File with ToBase64String',
      summary: 'Round-trip a PNG with ReadAllBytes and WriteAllBytes. Check the encoded length and compare SHA-256 hashes to verify the restored file.',
      sections: [
        ['Read the input as a byte array', 'A text reader can reinterpret image bytes or handle newlines while reading. Use the .NET ReadAllBytes method and pass its result to Convert.ToBase64String. The Base64 result is the first stage where this workflow needs a string.'],
        ['Run the round trip in a fresh folder', 'Download the original sample PNG into the current folder. The example resolves its full path and writes restored.png next to it. Use a fresh directory because WriteAllBytes replaces an existing file with that name.'],
        ['Check the length and the digest', 'For the 81-byte sample, the encoded length is 108 and the hash comparison returns True. If you already have a file containing Base64, read it with $value = Get-Content ./sample.b64 -Raw and use the FromBase64String and WriteAllBytes steps. Sending the restored byte array through Out-File would put it through a text output path.'],
      ],
    },
  },
];
