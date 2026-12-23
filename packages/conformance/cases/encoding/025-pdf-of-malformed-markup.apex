// Blob.toPdf of markup that is not well formed: nothing is refused.
// The file up to its dates and ID, which differ on every call: the page is in there, deflated.
String fixedPart(Blob pdf) {
  String hex = EncodingUtil.convertToHex(pdf);
  return EncodingUtil.base64Encode(EncodingUtil.convertFromHex(hex.substringBefore('2f4d6f6444617465')));
}
void show(String html) {
  Blob pdf = Blob.toPdf(html);
  System.debug(html.left(40) + ' | ' + pdf.size() + ' ' + fixedPart(pdf));
}
show('<html><body><p>Hello</body></html>');
show('<p>a<br>b</p>');
show('<p>a & b</p>');
show('a < b');
show('<p');
show('<!-- unclosed');
show('<p "x">y</p>');
show('</p>x');
show('<div>a<p>b</div>c');
show('<p>a<p>b');
show('<p>a<div>b</div>c</p>');
