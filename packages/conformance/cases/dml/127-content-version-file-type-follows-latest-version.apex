List<String> out = new List<String>();
ContentVersion one = new ContentVersion(Title = 'Doc', PathOnClient = 'doc.docx', VersionData = Blob.valueOf('one'));
insert one;
Id docId = [SELECT ContentDocumentId FROM ContentVersion WHERE Id = :one.Id].ContentDocumentId;
ContentVersion two = new ContentVersion(ContentDocumentId = docId, Title = 'Doc', PathOnClient = 'doc.pdf', VersionData = Blob.valueOf('twotwo'));
insert two;
ContentVersion three = new ContentVersion(ContentDocumentId = docId, Title = 'Doc', PathOnClient = 'doc', VersionData = Blob.valueOf('three'));
insert three;
ContentDocument d = [SELECT FileType, FileExtension, ContentSize, Title FROM ContentDocument WHERE Id = :docId];
out.add('document type=' + d.FileType + ' ext=' + d.FileExtension + ' size=' + d.ContentSize + ' title=' + d.Title);
for (ContentVersion v : [SELECT VersionNumber, IsLatest, FileType, FileExtension, PathOnClient FROM ContentVersion WHERE ContentDocumentId = :docId ORDER BY VersionNumber]) {
  out.add('version ' + v.VersionNumber + ' latest=' + v.IsLatest + ' type=' + v.FileType + ' ext=' + v.FileExtension + ' path=' + v.PathOnClient);
}
out.add('by type docx ' + [SELECT COUNT() FROM ContentVersion WHERE ContentDocumentId = :docId AND FileType = 'WORD_X']);
out.add('by ext pdf ' + [SELECT COUNT() FROM ContentVersion WHERE ContentDocumentId = :docId AND FileExtension = 'pdf']);
for (String s : out) System.debug(s);
delete [SELECT Id FROM ContentDocument WHERE Id = :docId];
