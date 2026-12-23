// Blob.toPdf of plain text in blocks: where the lines go, white space, characters outside ASCII.
// The file up to its dates and ID, which differ on every call: the page is in there, deflated.
String fixedPart(Blob pdf) {
  String hex = EncodingUtil.convertToHex(pdf);
  return EncodingUtil.base64Encode(EncodingUtil.convertFromHex(hex.substringBefore('2f4d6f6444617465')));
}
void show(String html) {
  Blob pdf = Blob.toPdf(html);
  System.debug(html.left(40) + ' | ' + pdf.size() + ' ' + fixedPart(pdf));
}
show('Hello');
show('<p>a</p><p>b</p>');
show('<p>a<br/>b<br/><br/>c</p>');
show('<div>a</div><div>b</div>');
show('<div>a<p>b</p>c</div>d');
show('<p>a</p><p></p><p>b</p>');
show('<p> a \n  b\tc </p>');
show('<div><div>a</div></div>b');
show('<p>a (b) \\ c</p>');
show('<p>æøå € “x” – ż 日 y</p>');
show('<p>&lt;a&gt; &amp; &copy; &#8364; &#x41; &bogus; b</p>');
show('<html><head><title>T</title></head><body>a</body></html>');
show('<div><p>a</p></div><div><p>b</p></div>');
show('<br/>a');
show('<P>a</P><DIV>b</DIV>');
