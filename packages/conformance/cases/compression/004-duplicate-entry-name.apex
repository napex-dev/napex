Compression.ZipWriter writer = new Compression.ZipWriter();
writer.addEntry('same.txt', Blob.valueOf('first'));
try { writer.addEntry('same.txt', Blob.valueOf('second')); System.debug('second add ok'); }
catch (Exception e) { System.debug('second add ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
  Compression.ZipReader reader = new Compression.ZipReader(writer.getArchive());
  System.debug('count ' + reader.getEntries().size());
  for (Compression.ZipEntry e : reader.getEntries()) System.debug('entry ' + e.getName() + ' = ' + reader.extract(e.getName()).toString());
} catch (Exception e) { System.debug('read ' + e.getTypeName() + ': ' + e.getMessage()); }
