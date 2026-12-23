// Blob.toPdf with page breaks, empty blocks and the font for characters Times lacks.
// The file up to its dates and ID, which differ on every call: the page is in there, deflated.
String fixedPart(Blob pdf) {
  String hex = EncodingUtil.convertToHex(pdf);
  return EncodingUtil.base64Encode(EncodingUtil.convertFromHex(hex.substringBefore('2f4d6f6444617465')));
}
void show(String html) {
  Blob pdf = Blob.toPdf(html);
  System.debug(html.left(40) + ' | ' + pdf.size() + ' ' + fixedPart(pdf));
}
show('<p>a</p><div style="page-break-before:always">b</div>');
show('<p>a</p><div style="page-break-before:always"></div><p>b</p>');
show('<p>a</p><p style="page-break-before: always;">b</p><p>c</p>');
show('<div style="page-break-before:always">a</div>');
show('<div style="page-break-after:always">a</div><p>b</p>');
show('<div style="page-break-after:always">a</div>');
show('<p>a</p><div style="page-break-before:always"></div><div style="page-break-before:always">b</div>');
show('<br/><div style="page-break-before:always">b</div>');
show('<html><body><p>a</p></body></html><div style="page-break-before:always"></div><html><body><p>b</p></body></html>');
show('<div>a<br/></div>b');
show('<p><br/></p>b');
show('<p>&nbsp;</p>b');
show('<p></p>a');
show('<div></div><p>a</p>');
show('<div class="x" id="y">a</div>');
show('<p>ab\u00a0c\u200bd</p>');
show('<p>' + 'a '.repeat(300) + '</p>');
show('<p>' + 'mmmmmmmmm-iiiiiiiii/'.repeat(8) + '</p>');
