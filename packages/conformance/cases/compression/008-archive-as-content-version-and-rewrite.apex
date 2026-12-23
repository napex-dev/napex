// The flow of a template merge: zip -> ContentVersion -> read back -> rewrite entries -> zip again.
Compression.ZipWriter writer = new Compression.ZipWriter();
writer.addEntry('word/document.xml', Blob.valueOf('<w:t>Hello {{Name}}</w:t>'));
writer.addEntry('[Content_Types].xml', Blob.valueOf('<Types xmlns="x"/>'));
writer.addEntry('bin/data.bin', EncodingUtil.base64Decode('AAECAwQFBgcICQoLDA0ODw=='));
String b64 = EncodingUtil.base64Encode(writer.getArchive());
Blob templateBlob = EncodingUtil.base64Decode(b64);
ContentVersion cv = new ContentVersion(Title = 'Archive', PathOnClient = 'archive.zip', VersionData = templateBlob);
insert cv;
Blob stored = [SELECT VersionData FROM ContentVersion WHERE Id = :cv.Id].VersionData;
System.debug('stored equals original ' + (EncodingUtil.base64Encode(stored) == b64));
Compression.ZipReader reader = new Compression.ZipReader(stored);
Compression.ZipWriter out = new Compression.ZipWriter();
for (Compression.ZipEntry entry : reader.getEntries()) {
  String name = entry.getName();
  if (name == 'word/document.xml') {
    out.addEntry(name, Blob.valueOf(reader.extract(name).toString().replace('{{Name}}', 'World')));
  } else {
    out.addEntry(name, reader.extract(name));
  }
}
Compression.ZipReader again = new Compression.ZipReader(out.getArchive());
for (Compression.ZipEntry entry : again.getEntries()) {
  Blob content = again.extract(entry.getName());
  System.debug('entry ' + entry.getName() + ' size=' + content.size() + ' hex=' + (entry.getName() == 'bin/data.bin' ? EncodingUtil.convertToHex(content) : content.toString()));
}
delete [SELECT Id FROM ContentDocument WHERE Id IN (SELECT ContentDocumentId FROM ContentVersion WHERE Id = :cv.Id)];
