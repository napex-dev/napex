// Blob.toPdf: the file's size, first bytes and text; an empty string, null, and what every call makes anew.
Blob pdf = Blob.toPdf('<html><body><p>Hello</p></body></html>');
String hex = EncodingUtil.convertToHex(pdf);
System.debug(pdf.size());
System.debug(hex.left(30));
System.debug(hex.right(12));
System.debug(pdf);
try { System.debug(pdf.toString()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
System.debug(EncodingUtil.convertFromHex(hex.substring(hex.indexOf('2f50726f6475636572'), hex.indexOf('7872656600') < 0 ? hex.indexOf('787265660a') : 0)).toString());
System.debug(pdf == Blob.toPdf('<html><body><p>Hello</p></body></html>'));
System.debug(Blob.toPdf('').size());
System.debug(Blob.toPdf(' ').size());
try { System.debug(Blob.toPdf(null)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
