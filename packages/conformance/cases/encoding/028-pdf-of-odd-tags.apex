// Blob.toPdf of tags that close themselves, odd quotes and entities, a break after a paragraph, meta and CDATA.
// The file up to its dates and ID, which differ on every call: the page is in there, deflated.
String fixedPart(Blob pdf) {
  String hex = EncodingUtil.convertToHex(pdf);
  return EncodingUtil.base64Encode(EncodingUtil.convertFromHex(hex.substringBefore('2f4d6f6444617465')));
}
void show(String html) {
  Blob pdf = Blob.toPdf(html);
  System.debug(html.left(40) + ' | ' + pdf.size() + ' ' + fixedPart(pdf));
}
show('<html><head><title/></head><body><p>Hello</p></body></html>');
show('<p>a</p><div style="page-break-after:always"/><p>b</p>');
show('<div/>a<p/>b');
show('<p class=it\'s>a</p><p>Bob\'s</p>');
show('<p>a</p><p style="page-break-after:always">b</p><p>c</p>');
show('<html><head><meta charset="utf-8"/></head><body><p>a</p></body></html>');
show('<meta charset="utf-8"><p>a</p>');
show('<p>a</br>b</p>');
show('<![CDATA[x]]><p>a</p>');
show('<p>a&nbsp b &amp c &lt d &copy2 &alpha; e</p>');
show('<p>a</p><br style="page-break-before:always"/><p>b</p>');
show('<title>T');
