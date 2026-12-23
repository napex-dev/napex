Compression.ZipWriter writer = new Compression.ZipWriter();
writer.addEntry('a.txt', Blob.valueOf('alpha'));
Compression.ZipReader reader = new Compression.ZipReader(writer.getArchive());
try { Blob b = reader.extract('missing.txt'); System.debug('missing -> ' + (b == null ? 'null' : b.toString())); }
catch (Exception e) { System.debug('missing ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Blob b = reader.extract((String) null); System.debug('null name -> ' + (b == null ? 'null' : b.toString())); }
catch (Exception e) { System.debug('null name ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Blob b = reader.extract('A.TXT'); System.debug('other case -> ' + (b == null ? 'null' : b.toString())); }
catch (Exception e) { System.debug('other case ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Blob b = reader.extract('/a.txt'); System.debug('leading slash -> ' + (b == null ? 'null' : b.toString())); }
catch (Exception e) { System.debug('leading slash ' + e.getTypeName() + ': ' + e.getMessage()); }
