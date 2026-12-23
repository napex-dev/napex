Compression.ZipWriter writer = new Compression.ZipWriter();
try {
  Blob empty = writer.getArchive();
  System.debug('empty archive size ' + empty.size() + ' hex ' + EncodingUtil.convertToHex(empty));
  System.debug('empty entries ' + new Compression.ZipReader(empty).getEntries().size());
} catch (Exception e) { System.debug('empty ' + e.getTypeName() + ': ' + e.getMessage()); }
Compression.ZipWriter w2 = new Compression.ZipWriter();
w2.addEntry('one.txt', Blob.valueOf('1'));
Blob first = w2.getArchive();
try {
  w2.addEntry('two.txt', Blob.valueOf('2'));
  Blob second = w2.getArchive();
  System.debug('after reuse entries ' + new Compression.ZipReader(second).getEntries().size() + ' firstEntries ' + new Compression.ZipReader(first).getEntries().size());
} catch (Exception e) { System.debug('reuse ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
  Blob again = w2.getArchive();
  System.debug('getArchive twice entries ' + new Compression.ZipReader(again).getEntries().size());
} catch (Exception e) { System.debug('twice ' + e.getTypeName() + ': ' + e.getMessage()); }
