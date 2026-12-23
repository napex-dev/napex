List<String> out = new List<String>();
List<String> paths = new List<String>{ 'noext', 'unknown.qqq', 'a.b.docx', 'a.docx.zip', '.docx', 'trailingdot.', 'a.', 'dir/sub/file.docx', 'C:\\dir\\file.xlsx', 'file name with spaces.pdf', 'a.docx ', 'a. docx' };
Set<Id> docs = new Set<Id>();
for (String p : paths) {
  try {
    ContentVersion cv = new ContentVersion(Title = 'T', PathOnClient = p, VersionData = Blob.valueOf('data'));
    insert cv;
    ContentVersion r = [SELECT ContentDocumentId, Title, PathOnClient, FileType, FileExtension, ContentSize FROM ContentVersion WHERE Id = :cv.Id];
    ContentDocument d = [SELECT Title, FileType, FileExtension, ContentSize FROM ContentDocument WHERE Id = :r.ContentDocumentId];
    docs.add(r.ContentDocumentId);
    out.add(p + ' -> version type=' + r.FileType + ' ext=' + r.FileExtension + ' path=' + r.PathOnClient + ' title=' + r.Title + ' | doc type=' + d.FileType + ' ext=' + d.FileExtension + ' title=' + d.Title + ' size=' + d.ContentSize);
  } catch (Exception e) { out.add(p + ' -> ' + e.getTypeName() + ': ' + e.getMessage()); }
}
for (String s : out) System.debug(s);
delete [SELECT Id FROM ContentDocument WHERE Id IN :docs];
