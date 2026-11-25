const groups = {
  files: {en: 'Files, compression and size limits', ko: '파일 복원·압축·용량', entries: require('./files.cjs')},
  text: {en: 'Invisible differences in text', ko: '눈에 보이지 않는 텍스트 차이', entries: require('./text.cjs')},
  formats: {en: 'APIs, email and data formats', ko: 'API·이메일·데이터 형식', entries: require('./formats.cjs')},
  recipes: {en: 'Code and command-line examples', ko: '언어별 코드와 터미널 사용법', entries: require('./recipes.cjs')},
};
const sources = {
  base64: ['RFC 4648 · Base16, Base32, Base64', 'https://datatracker.ietf.org/doc/html/rfc4648'],
  dataURL: ['RFC 2397 · data URL', 'https://datatracker.ietf.org/doc/html/rfc2397'],
  png: ['W3C · PNG datastream structure', 'https://www.w3.org/TR/png-3/#5PNG-file-signature'],
  gzip: ['RFC 1952 · GZIP', 'https://datatracker.ietf.org/doc/html/rfc1952'],
  json: ['RFC 8259 · JSON strings', 'https://datatracker.ietf.org/doc/html/rfc8259#section-7'],
  mime: ['RFC 2045 · Base64 Content-Transfer-Encoding', 'https://datatracker.ietf.org/doc/html/rfc2045#section-6.8'],
  multipart: ['RFC 2046 · Multipart syntax', 'https://datatracker.ietf.org/doc/html/rfc2046#section-5.1.1'],
  normalization: ['Unicode · Normalization Forms', 'https://www.unicode.org/reports/tr15/'],
  unicodeBOM: ['Unicode · UTF and byte order marks', 'https://www.unicode.org/faq/utf_bom.html'],
  pythonBOM: ['Python · utf-8-sig', 'https://docs.python.org/3/library/codecs.html#encodings.utf_8_sig'],
  python64: ['Python · base64', 'https://docs.python.org/3/library/base64.html'],
  pythonBytes: ['Python · bytes', 'https://docs.python.org/3/library/stdtypes.html#bytes-objects'],
  pythonHash: ['Python · hashlib', 'https://docs.python.org/3/library/hashlib.html'],
  pythonGzip: ['Python · gzip', 'https://docs.python.org/3/library/gzip.html'],
  pythonEmail: ['Python · get_payload', 'https://docs.python.org/3/library/email.compat32-message.html#email.message.Message.get_payload'],
  nodeBuffer: ['Node.js · Buffer', 'https://nodejs.org/api/buffer.html'],
  java64: ['Java · java.util.Base64', 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Base64.html'],
  fileReader: ['MDN · FileReader.readAsDataURL()', 'https://developer.mozilla.org/en-US/docs/Web/API/FileReader/readAsDataURL'],
  blob: ['MDN · Blob.arrayBuffer()', 'https://developer.mozilla.org/en-US/docs/Web/API/Blob/arrayBuffer'],
  gnu64: ['GNU coreutils · base64', 'https://www.gnu.org/software/coreutils/manual/html_node/base64-invocation.html'],
  dotnet64: ['.NET · Convert.FromBase64String', 'https://learn.microsoft.com/en-us/dotnet/api/system.convert.frombase64string'],
  dotnetFile: ['.NET · File.ReadAllBytes', 'https://learn.microsoft.com/en-us/dotnet/api/system.io.file.readallbytes'],
  psHash: ['PowerShell · Get-FileHash', 'https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/get-filehash'],
};
const articles = Object.values(groups).flatMap(group => group.entries);
const languages = ['en', 'ko'];
function home(lang) {
  return lang === 'en' ? '/' : '/ko/';
}
function articlePath(lang, slug) {
  return home(lang) + 'articles/' + slug + '.html';
}
module.exports = {groups, sources, articles, languages, home, articlePath};
