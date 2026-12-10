module.exports = [
  {
    slug: 'base64-newline-lf-crlf', tool: 'decode', refs: ['pythonBytes'], related: ['terminal-base64-files', 'utf8-bom-base64'],
    // Each row names an input and gives its bytes; the renderer also displays its Base64.
    bytes: [['OK', '4f4b'], ['OK + LF', '4f4b0a'], ['OK + CRLF', '4f4b0d0a']],
    ko: {
      title: 'echo base64 결과가 웹 인코더와 다른 이유: LF·CRLF 줄바꿈 차이',
      summary: '화면에는 똑같이 OK가 보이는데 끝 문자가 달라진다면 마지막 바이트를 확인하세요. 줄바꿈 없음, LF, CRLF 세 경우를 비교합니다.',
      sections: [
        ['결과를 양쪽에서 다시 풀어 보세요', '터미널에서 echo OK를 실행하면 보통 OK 뒤에 줄바꿈이 붙습니다. 웹 입력창에 직접 친 OK에는 그 바이트가 없습니다. 두 결과를 복원해 길이부터 비교하면 입력 차이와 인코더 설정 문제를 구분할 수 있습니다.'],
        ['OK의 마지막 바이트 읽기', '아래 세 값을 디코딩하면 출력 첫 줄에는 모두 OK가 보입니다. 실제로는 각각 2, 3, 4바이트입니다. 0A는 LF이고, 0D 0A는 Windows 텍스트 파일에서 흔한 CRLF입니다. 끝의 등호 개수만으로 줄바꿈 종류를 알아낼 수는 없습니다.'],
        ['동일한 입력으로 비교 실험하기', '터미널에서 printf %s OK | base64를 실행하면 결과는 T0s=입니다. 파일 전체가 대상이라면 파일을 그대로 읽으세요. 텍스트 편집기를 거쳐 줄바꿈을 통일하면 파일 자체가 달라집니다. 여러 줄로 나뉜 Base64 출력에서 줄을 접는 문제는 원문 끝에 개행이 있는 문제와 별개입니다.'],
      ],
    },
    en: {
      title: 'Why echo | base64 Differs from Web Encoders: Trailing LF and CRLF',
      summary: 'Trace the difference to the final byte. Compare OK with no newline, a Unix LF and a Windows CRLF, then reproduce the exact input in a shell.',
      sections: [
        ['Decode both results before changing settings', 'A typical echo OK command writes a newline after OK. Typing OK into a web text box usually supplies only the two letters. Decode both outputs and compare the byte counts to distinguish a different input from a different encoding setting.'],
        ['Read the last byte of each sample', 'The first visible line of all three decoded examples says OK. Their lengths are two, three and four bytes. LF is 0A and CRLF is 0D 0A. Looking at the padding alone cannot tell you which line ending the original file contained.'],
        ['Repeat with controlled input', 'Run printf %s OK | base64 for a two-byte input and an output of T0s=. For a whole file, read it directly rather than moving its contents through an editor that normalizes newlines. Line wrapping added to the encoded output is a separate operation from a newline inside the original text.'],
      ],
    },
  },
  {
    slug: 'utf8-bom-base64', tool: 'fileDecode', refs: ['unicodeBOM', 'pythonBOM'], related: ['utf16-byte-order', 'file-round-trip-checksum'],
    bytes: [['id', '6964'], ['BOM + id', 'efbbbf6964']],
    ko: {
      title: '77u/로 시작하는 Base64: UTF-8 BOM(EF BB BF)과 CSV 첫 열 오류 해결',
      summary: 'CSV의 첫 열 이름이 id처럼 보이는데 조회가 실패할 때가 있습니다. EF BB BF 세 바이트가 어디에 붙었는지 확인해 보세요.',
      sections: [
        ['첫 번째 열만 조회에 실패하는 경우', '어떤 프로그램은 파일 맨 앞의 UTF-8 BOM을 읽고 건너뜁니다. 다른 프로그램은 이를 U+FEFF 문자로 남깁니다. 후자의 경우 열 이름이 눈으로 보기에 id여도 문자열 길이가 한 글자 더 길어서 id로 조회할 수 없습니다.'],
        ['BOM을 포함한 값과 제외한 값 비교하기', '아래 두 입력은 화면에서 똑같이 보일 수 있습니다. 짧은 헤더 id 앞에 EF BB BF를 붙이면 Base64가 77u/로 시작하고 복원 길이가 2에서 5바이트로 늘어납니다. 파일 디코딩으로 복원한 바이트를 열어 앞 세 자리를 확인하세요.'],
        ['CSV를 읽는 시점에 처리하세요', 'Python에서는 UTF-8 CSV를 open(path, encoding="utf-8-sig", newline="")로 열면 시작 BOM이 있을 때 한 번 건너뜁니다. 원본 보존이나 체크섬 확인이 목적이면 원본 파일은 그대로 두세요. 텍스트 전체에서 U+FEFF를 일괄 삭제하면 중간에 있던 문자까지 바뀝니다.'],
      ],
    },
    en: {
      title: 'Base64 Starting with 77u/: Fix UTF-8 BOM (EF BB BF) in CSV Headers',
      summary: 'A UTF-8 byte order mark can become an invisible character in the first column name. Compare a two-byte header with its five-byte counterpart.',
      sections: [
        ['Look at the first column name', 'Some readers consume a UTF-8 BOM at the start of a file. Others leave a leading U+FEFF in the decoded string. In the latter case, a column can display as id while a lookup for the two-character string id fails.'],
        ['Compare the original file bytes', 'Adding EF BB BF before the letters id changes the decoded length from two to five bytes. It also makes the Base64 start with 77u/. A text preview may hide the difference. Restore the file as bytes and inspect the first three before editing the CSV.'],
        ['Handle the marker when opening the CSV', 'In Python, open(path, encoding="utf-8-sig", newline="") consumes an initial BOM when present. Keep the source file untouched if its checksum matters. Replacing every U+FEFF in the text would also affect occurrences away from the start of the file.'],
      ],
    },
  },
  {
    slug: 'utf16-byte-order', tool: 'decode', refs: ['unicodeBOM'], related: ['utf8-bom-base64', 'unicode-normalization-base64'],
    bytes: [['A가 · UTF-16LE', '410000ac'], ['A가 · UTF-16BE', '0041ac00']],
    ko: {
      title: 'Base64를 풀면 00이 반복될 때 UTF-16LE와 BE 구분하기',
      summary: 'A와 가를 같은 순서로 쓴 두 문자열이 서로 다른 Base64가 됩니다. UTF-16에서 바이트 순서를 읽고 디코덱스에서 결과를 비교하세요.',
      sections: [
        ['두 바이트를 한 단위로 나누세요', 'A의 코드 단위는 0041이고 가는 AC00입니다. 리틀 엔디언(LE)은 낮은 바이트를 먼저, 빅 엔디언(BE)은 높은 바이트를 먼저 저장합니다. 따라서 ASCII가 많은 UTF-16 문서를 UTF-8로 잘못 열면 중간중간 널 문자가 보일 수 있습니다.'],
        ['같은 원문을 두 설정으로 복원하기', '첫 행의 Base64를 디코덱스에 넣고 원본 문자 인코딩에서 UTF-16LE를 선택하세요. 둘째 행은 UTF-16BE를 선택해야 원문 ‘A가’가 나옵니다. 두 예제 모두 시작 BOM을 생략해, 바이트 순서 자체가 어떻게 다른지 볼 수 있습니다.'],
        ['순서를 결정할 단서가 부족하다면', 'UTF-16이라는 사실을 아는 파일의 시작이 FF FE이면 LE, FE FF이면 BE를 가리킵니다. BOM이 없으면 발신 프로그램의 설정이나 알고 있는 문자열로 확인하세요. 바이너리 파일에도 00이 자주 나타날 수 있으므로 널 바이트 하나만으로 UTF-16이라고 판단하기는 어렵습니다.'],
      ],
    },
    en: {
      title: 'Decode UTF-16LE and UTF-16BE Base64 when text contains NUL bytes',
      summary: 'Encode the same Latin and Korean characters in both byte orders. Use their code units to choose the correct setting even when the sample has no BOM.',
      sections: [
        ['Group the bytes in pairs', 'The code units for A and 가 are 0041 and AC00. Little-endian UTF-16 stores the low byte of each pair first. Big-endian UTF-16 stores the high byte first. ASCII-heavy UTF-16 data read as UTF-8 often shows unexpected NUL characters.'],
        ['Restore the same two characters twice', 'Paste the first Base64 sample into Decodex and select UTF-16LE as the source encoding. Use UTF-16BE for the second sample. Each gives A가 with its matching setting. Both samples omit the BOM so you can see the byte order without that extra marker.'],
        ['Resolve an ambiguous file', 'For a file known to be UTF-16, an initial FF FE identifies little-endian order and FE FF identifies big-endian order. Without a BOM, consult the producer or check a known word. Runs of zero bytes also occur in binary formats, so they are only a clue.'],
      ],
    },
  },
  {
    slug: 'unicode-normalization-base64', tool: 'encode', refs: ['normalization'], related: ['utf16-byte-order', 'base64-newline-lf-crlf'],
    bytes: [['é · NFC', 'c3a9'], ['é · NFD', '65cc81'], ['가 · NFC', 'eab080'], ['가 · NFD', 'e18480e185a1']],
    ko: {
      title: '같은 한글 파일명의 Base64가 다른 이유를 NFC와 NFD로 확인하기',
      summary: '‘가’와 ‘é’는 화면에 같게 표시돼도 서로 다른 코드 포인트로 저장될 수 있습니다. 정규화가 UTF-8 바이트와 Base64에 미치는 영향을 비교합니다.',
      sections: [
        ['파일 이름과 파일 내용을 구분하세요', '여기서는 파일명이라는 문자열만 UTF-8로 인코딩합니다. 예를 들어 가를 한 글자 U+AC00으로 저장할 수도, 초성 U+1100과 중성 U+1161로 저장할 수도 있습니다. 폰트는 두 표현을 같은 음절 모양으로 그릴 수 있습니다.'],
        ['네 가지 입력을 바이트로 비교하기', '아래에서 NFC의 가는 3바이트이고 NFD의 가는 6바이트입니다. é도 한 코드 포인트 또는 e와 결합 악센트로 표현됩니다. 표의 Base64를 각각 UTF-8로 풀면 바이트 수가 달라도 표시된 글자만으로는 구분하기 어렵습니다.'],
        ['검색용 이름과 원본 보존의 기준 정하기', '사용자가 입력한 이름끼리 비교하려면 양쪽에 JavaScript의 name.normalize("NFC")를 적용한 뒤 비교할 수 있습니다. 업로드한 파일명을 원래 바이트 그대로 다시 보내거나 해시를 재현해야 한다면 정규화하기 전 값도 보존하세요.'],
      ],
    },
    en: {
      title: 'Why identical-looking Unicode filenames produce different Base64',
      summary: 'Compare composed and decomposed forms of é and the Korean syllable 가. The rendered names can match even though the UTF-8 bytes differ.',
      sections: [
        ['Isolate the filename as text', 'This experiment encodes the filename string, independently of any file contents. A Korean syllable can be stored as U+AC00 or as the pair U+1100 U+1161. A font can draw both sequences as 가, hiding the difference during a visual comparison.'],
        ['Compare the four byte sequences', 'The composed Korean sample takes three UTF-8 bytes. Its decomposed equivalent takes six. The letter é likewise has a single-code-point form and an e followed by a combining accent. Decode the rows as UTF-8 to see how little the display reveals about byte length.'],
        ['Choose a comparison rule', 'For a name lookup, normalize both candidate strings with JavaScript name.normalize("NFC") before comparing. For a byte-for-byte round trip or a digest of the original name, keep the exact source value. Applying normalization silently changes what will be encoded next.'],
      ],
    },
  },
  {
    slug: 'double-base64', tool: 'decode', refs: ['base64'], related: ['json-binary-field', 'hex-versus-base64'],
    bytes: [['OK', '4f4b'], ['T0s=', '5430733d']],
    ko: {
      title: 'Base64를 풀었는데 또 Base64가 나오면 이중 인코딩일까?',
      summary: 'VDBzPQ==를 한 번 풀면 T0s=, 다시 풀면 OK가 됩니다. 어느 단계에서 한 번 더 인코딩됐는지 실제 전송 값을 따라가며 찾아봅니다.',
      sections: [
        ['첫 복원 결과를 기록하세요', '원문 OK를 인코딩한 값은 T0s=입니다. 다음 시스템이 이 네 글자를 원본 바이트처럼 다시 인코딩하면 VDBzPQ==가 됩니다. 디코더에 바깥 값을 넣고 결과를 복사해 두세요. 이 중간값이 발신 시스템을 추적할 단서입니다.'],
        ['입력이 무엇이었는지 거꾸로 비교하기', '첫 번째 행은 문자 두 개를, 두 번째 행은 Base64 결과 문자 네 개를 입력으로 삼습니다. 디코더에서 두 단계를 반대로 밟으면 원래 OK로 돌아옵니다. 각 단계에서 바이트 수가 4와 2 중 어느 쪽인지 확인해 보세요.'],
        ['몇 번 풀지는 데이터 계약으로 정하세요', '발신 필드가 원문을 받는지, 이미 인코딩한 값을 받는지 확인하세요. SDK나 저장 계층이 변환해 준다면 그 직전과 직후 값을 위 표와 대조하면 중복 지점을 찾을 수 있습니다. 원문 자체가 T0s=인 경우도 있으므로 형태가 비슷하다는 이유만으로 계속 풀면 내용이 바뀝니다.'],
      ],
    },
    en: {
      title: 'How to diagnose double-encoded Base64',
      summary: 'Trace VDBzPQ== through its intermediate value T0s= back to OK. Use the intermediate bytes to find the step that encoded an existing Base64 string.',
      sections: [
        ['Keep the first decoded value', 'Encoding the two letters OK produces T0s=. A second system that treats these four printable characters as fresh input produces VDBzPQ==. Decode the outer value and record the intermediate string before changing anything else.'],
        ['Work backward through the two rows', 'The first row starts with the two message bytes. The second row starts with the four characters spelling the first Base64 result. Reverse the operations in the decoder. You should see four bytes after the outer decode and two after the inner one.'],
        ['Use the field contract as a stopping rule', 'Find out whether the sender expects raw bytes or pre-encoded text. Compare values immediately before and after any SDK or storage layer that transforms that field. A message could legitimately contain the literal text T0s=. Repeatedly decoding everything that resembles Base64 can silently change the intended message.'],
      ],
    },
  },
];
