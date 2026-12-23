// Several files inserted in one DML statement, as a bulk import does.
List<String> out = new List<String>();
List<ContentVersion> cvs = new List<ContentVersion>{
  new ContentVersion(Title = 'F1.xlsx', PathOnClient = 'F1.xlsx', VersionData = Blob.valueOf('a')),
  new ContentVersion(Title = 'F2.xlsx', PathOnClient = 'F2.xlsx', VersionData = Blob.valueOf('bb')),
  new ContentVersion(Title = 'F3.txt', PathOnClient = 'F3.txt', VersionData = Blob.valueOf('ccc'))
};
insert cvs;
Set<Id> ids = new Map<Id, ContentVersion>(cvs).keySet();
for (ContentVersion v : [SELECT Title, FileType, FileExtension, ContentSize, ContentDocumentId FROM ContentVersion WHERE Id IN :ids ORDER BY Title]) {
  out.add(v.Title + ' ' + v.FileType + ' ' + v.FileExtension + ' ' + v.ContentSize);
}
Set<Id> docIds = new Set<Id>();
for (ContentVersion v : [SELECT ContentDocumentId FROM ContentVersion WHERE Id IN :ids]) docIds.add(v.ContentDocumentId);
out.add('documents ' + docIds.size());
for (ContentDocument d : [SELECT Title, FileType, FileExtension FROM ContentDocument WHERE Id IN :docIds ORDER BY Title]) out.add('doc ' + d.Title + ' ' + d.FileType + ' ' + d.FileExtension);
for (String s : out) System.debug(s);
delete [SELECT Id FROM ContentDocument WHERE Id IN :docIds];
