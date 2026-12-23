Compression.ZipWriter writer = new Compression.ZipWriter();
writer.addEntry('plain.txt', Blob.valueOf('hello'));
writer.addEntry('folder/', Blob.valueOf(''));
writer.addEntry('repeat.txt', Blob.valueOf('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'));
Compression.ZipReader reader = new Compression.ZipReader(writer.getArchive());
for (Compression.ZipEntry e : reader.getEntries()) {
  System.debug('entry name=' + e.getName() + ' uncompressed=' + e.getUncompressedSize() + ' compressedNonNegative=' + (e.getCompressedSize() >= 0) + ' directory=' + e.getName().endsWith('/') + ' hasModified=' + (e.getLastModifiedTime() != null) + ' comment=' + e.getComment());
}
