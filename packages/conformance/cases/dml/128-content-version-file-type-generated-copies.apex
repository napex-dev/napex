// A rendition-style copy: Title from the source, PathOnClient = Title + '.pdf'; a zip bundle with ContentLocation S.
List<String> out = new List<String>();
ContentVersion src = new ContentVersion(Title = 'Test Document', PathOnClient = 'TestDocument.docx', VersionData = Blob.valueOf('src'), ContentLocation = 'S');
insert src;
ContentVersion srcRow = [SELECT ContentDocumentId, Title, PathOnClient, FileType, FileExtension, ContentLocation FROM ContentVersion WHERE Id = :src.Id];
out.add('source ' + srcRow.FileType + ' ' + srcRow.FileExtension + ' ' + srcRow.ContentLocation);
ContentVersion pdf = new ContentVersion(Title = srcRow.Title, PathOnClient = srcRow.Title + '.pdf', VersionData = Blob.valueOf('pdf'));
insert pdf;
ContentVersion pdfRow = [SELECT ContentDocumentId, Title, PathOnClient, FileType, FileExtension FROM ContentVersion WHERE Id = :pdf.Id];
out.add('pdf ' + pdfRow.PathOnClient + ' ' + pdfRow.FileType + ' ' + pdfRow.FileExtension + ' sameDoc=' + (pdfRow.ContentDocumentId == srcRow.ContentDocumentId));
ContentVersion zip = new ContentVersion(Title = 'bundle.zip', PathOnClient = 'bundle.zip', VersionData = Blob.valueOf('zipdata'), ContentLocation = 'S');
insert zip;
ContentVersion zipRow = [SELECT ContentDocumentId, FileType, FileExtension, ContentLocation FROM ContentVersion WHERE Id = :zip.Id];
out.add('zip ' + zipRow.FileType + ' ' + zipRow.FileExtension + ' ' + zipRow.ContentLocation);
List<ContentVersion> byType = [SELECT PathOnClient FROM ContentVersion WHERE Id IN (:src.Id, :pdf.Id, :zip.Id) AND FileExtension IN ('docx', 'zip') ORDER BY PathOnClient];
for (ContentVersion v : byType) out.add('ext filter ' + v.PathOnClient);
try {
  srcRow.PathOnClient = 'Renamed.xlsx';
  update srcRow;
  ContentVersion again = [SELECT PathOnClient, FileType, FileExtension FROM ContentVersion WHERE Id = :src.Id];
  out.add('after update ' + again.PathOnClient + ' ' + again.FileType + ' ' + again.FileExtension);
} catch (Exception e) { out.add('update ' + e.getTypeName() + ': ' + e.getMessage()); }
for (String s : out) System.debug(s);
delete [SELECT Id FROM ContentDocument WHERE Id IN (:srcRow.ContentDocumentId, :pdfRow.ContentDocumentId, :zipRow.ContentDocumentId)];
