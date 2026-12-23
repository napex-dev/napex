// Lookup by name and by entry. If one of these methods does not exist in the org, the recorded compile error says which.
Compression.ZipWriter writer = new Compression.ZipWriter();
writer.addEntry('x/one.txt', Blob.valueOf('one'));
writer.addEntry('two.txt', Blob.valueOf('two'));
Compression.ZipReader reader = new Compression.ZipReader(writer.getArchive());
Map<String, Compression.ZipEntry> byName = reader.getEntriesMap();
List<String> names = new List<String>(byName.keySet());
names.sort();
System.debug('map keys ' + names);
System.debug('has one ' + byName.containsKey('x/one.txt') + ' has missing ' + byName.containsKey('nope'));
Compression.ZipEntry one = reader.getEntry('x/one.txt');
System.debug('getEntry ' + one.getName() + ' extract by entry ' + reader.extract(one).toString());
try { Compression.ZipEntry none = reader.getEntry('nope'); System.debug('getEntry missing -> ' + (none == null ? 'null' : none.getName())); }
catch (Exception e) { System.debug('getEntry missing ' + e.getTypeName() + ': ' + e.getMessage()); }
