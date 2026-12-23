Compression.ZipWriter writer = new Compression.ZipWriter();
try { writer.addEntry(null, Blob.valueOf('x')); System.debug('null name ok'); } catch (Exception e) { System.debug('null name ' + e.getTypeName() + ': ' + e.getMessage()); }
try { writer.addEntry('', Blob.valueOf('x')); System.debug('empty name ok'); } catch (Exception e) { System.debug('empty name ' + e.getTypeName() + ': ' + e.getMessage()); }
try { writer.addEntry('nullblob.txt', null); System.debug('null blob ok'); } catch (Exception e) { System.debug('null blob ' + e.getTypeName() + ': ' + e.getMessage()); }
try { writer.addEntry('emptyblob.txt', Blob.valueOf('')); System.debug('empty blob ok'); } catch (Exception e) { System.debug('empty blob ' + e.getTypeName() + ': ' + e.getMessage()); }
try { writer.addEntry('/abs.txt', Blob.valueOf('abs')); System.debug('absolute ok'); } catch (Exception e) { System.debug('absolute ' + e.getTypeName() + ': ' + e.getMessage()); }
try { writer.addEntry('uni-æøå.txt', Blob.valueOf('æøå')); System.debug('unicode ok'); } catch (Exception e) { System.debug('unicode ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
  Compression.ZipReader reader = new Compression.ZipReader(writer.getArchive());
  for (Compression.ZipEntry e : reader.getEntries()) System.debug('entry [' + e.getName() + '] size=' + reader.extract(e.getName()).size());
} catch (Exception e) { System.debug('read ' + e.getTypeName() + ': ' + e.getMessage()); }
