// What ZipReader.extract says for a null entry.
Compression.ZipWriter writer = new Compression.ZipWriter();
writer.addEntry('a.txt', Blob.valueOf('a'));
Compression.ZipReader reader = new Compression.ZipReader(writer.getArchive());
Compression.ZipEntry entry;
try { System.debug(reader.extract(entry)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
