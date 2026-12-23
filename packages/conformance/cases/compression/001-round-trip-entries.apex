Compression.ZipWriter writer = new Compression.ZipWriter();
writer.addEntry('a.txt', Blob.valueOf('alpha'));
writer.addEntry('dir/b.txt', Blob.valueOf('bravo bravo bravo'));
writer.addEntry('[Content_Types].xml', Blob.valueOf('<Types/>'));
Blob archive = writer.getArchive();
System.debug('archive is blob ' + (archive != null) + ' nonEmpty ' + (archive.size() > 0));
System.debug('magic ' + EncodingUtil.convertToHex(archive).substring(0, 8));
Compression.ZipReader reader = new Compression.ZipReader(archive);
List<Compression.ZipEntry> entries = reader.getEntries();
System.debug('count ' + entries.size());
for (Compression.ZipEntry e : entries) {
  System.debug('entry ' + e.getName() + ' content=' + reader.extract(e.getName()).toString() + ' size=' + reader.extract(e.getName()).size());
}
System.debug('type ' + ((Object) reader instanceof Compression.ZipReader) + ' ' + ((Object) writer instanceof Compression.ZipWriter));
