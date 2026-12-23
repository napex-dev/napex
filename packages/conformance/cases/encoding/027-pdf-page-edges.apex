// Blob.toPdf at the edges of a page: what the last line and the margins under it do, and margins at the top.
// The file up to its dates and ID, which differ on every call: the page is in there, deflated.
String fixedPart(Blob pdf) {
  String hex = EncodingUtil.convertToHex(pdf);
  return EncodingUtil.base64Encode(EncodingUtil.convertFromHex(hex.substringBefore('2f4d6f6444617465')));
}
void show(String html) {
  Blob pdf = Blob.toPdf(html);
  System.debug(html.left(40) + ' | ' + pdf.size() + ' ' + fixedPart(pdf));
}
show('<p>a</p>'.repeat(26));
show('<p>a</p>'.repeat(27));
show('<p>a</p>'.repeat(28));
show('<div>a</div>'.repeat(52));
show('<div>a</div>'.repeat(53));
show('<div>a</div>'.repeat(54));
show('<div>a</div>'.repeat(53) + '<p>b</p>');
show('<p></p>'.repeat(3) + '<p>a</p>');
show('<br/><p>a</p>');
show('<div></div>a');
show('<p>a</p><div style="page-break-before:always"><p>b</p></div>');
show('<p style="page-break-before:always">a</p>');
show('<p>a</p><div><div style="page-break-before:always">b</div>c</div>');
show('<html><body><p>a</p></body></html><html><body><p>b</p></body></html>');
show('<p></p>');
show('<div style="page-break-before:always"></div>');
