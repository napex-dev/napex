// Blob.toPdf of long text: where a line wraps and where a page ends.
// The file up to its dates and ID, which differ on every call: the page is in there, deflated.
String fixedPart(Blob pdf) {
  String hex = EncodingUtil.convertToHex(pdf);
  return EncodingUtil.base64Encode(EncodingUtil.convertFromHex(hex.substringBefore('2f4d6f6444617465')));
}
void show(String html) {
  Blob pdf = Blob.toPdf(html);
  System.debug(html.left(40) + ' | ' + pdf.size() + ' ' + fixedPart(pdf));
}
show('<p>' + 'The quick brown fox jumps over the lazy dog. '.repeat(8) + '</p>');
show('<p>' + 'W'.repeat(60) + '</p>');
show('<p>ab ' + 'W'.repeat(60) + ' cd</p>');
show('<p>' + 'AVATAR, To-day: well-known 1234567890 (mm) '.repeat(6) + '</p>');
show('<p>a</p>'.repeat(60));
show('a<br/>'.repeat(120));
show('<p>' + 'The quick brown fox jumps over the lazy dog. '.repeat(120) + '</p>');
show('<div>a</div>'.repeat(110));
