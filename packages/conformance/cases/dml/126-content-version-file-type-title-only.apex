List<String> out = new List<String>();
Set<Id> docs = new Set<Id>();
List<ContentVersion> cvs = new List<ContentVersion>{
  new ContentVersion(Title = 'Report', VersionData = Blob.valueOf('data')),
  new ContentVersion(Title = 'Report.docx', VersionData = Blob.valueOf('data')),
  new ContentVersion(Title = 'Report.pdf', PathOnClient = 'other.xlsx', VersionData = Blob.valueOf('data')),
  new ContentVersion(Title = 'Report', PathOnClient = '', VersionData = Blob.valueOf('data')),
  new ContentVersion(Title = 'Report.zip', PathOnClient = 'Report', VersionData = Blob.valueOf('data'))
};
for (ContentVersion cv : cvs) {
  String label = 'title=' + cv.Title + ' path=' + cv.PathOnClient;
  try {
    insert cv;
    ContentVersion r = [SELECT ContentDocumentId, Title, PathOnClient, FileType, FileExtension, ContentSize FROM ContentVersion WHERE Id = :cv.Id];
    ContentDocument d = [SELECT Title, FileType, FileExtension FROM ContentDocument WHERE Id = :r.ContentDocumentId];
    docs.add(r.ContentDocumentId);
    out.add(label + ' -> version type=' + r.FileType + ' ext=' + r.FileExtension + ' path=' + r.PathOnClient + ' title=' + r.Title + ' | doc type=' + d.FileType + ' ext=' + d.FileExtension);
  } catch (Exception e) { out.add(label + ' -> ' + e.getTypeName() + ': ' + e.getMessage()); }
}
for (String s : out) System.debug(s);
delete [SELECT Id FROM ContentDocument WHERE Id IN :docs];
