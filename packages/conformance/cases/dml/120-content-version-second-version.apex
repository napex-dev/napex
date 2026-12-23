List<String> out = new List<String>();
ContentVersion one = new ContentVersion(Title = 'One', VersionData = Blob.valueOf('abc'), PathOnClient = 'a.txt');
insert one;
Id docId = [SELECT ContentDocumentId FROM ContentVersion WHERE Id = :one.Id].ContentDocumentId;
ContentVersion two = new ContentVersion(ContentDocumentId = docId, Title = 'Two', VersionData = Blob.valueOf('abcdef'), PathOnClient = 'b.txt');
insert two;
ContentDocument d = [SELECT Title, ContentSize, LatestPublishedVersionId, FileType, FileExtension FROM ContentDocument WHERE Id = :docId];
out.add('document title=' + d.Title + ' size=' + d.ContentSize + ' latestIsTwo=' + (d.LatestPublishedVersionId == two.Id) + ' latestIsOne=' + (d.LatestPublishedVersionId == one.Id) + ' type=' + d.FileType + ' ext=' + d.FileExtension);
for (ContentVersion v : [SELECT Title, IsLatest, VersionNumber, ContentSize, FileExtension, PathOnClient, ContentDocumentId FROM ContentVersion ORDER BY VersionNumber]) {
  out.add('version ' + v.Title + ' latest=' + v.IsLatest + ' number=' + v.VersionNumber + ' size=' + v.ContentSize + ' ext=' + v.FileExtension + ' path=' + v.PathOnClient + ' sameDoc=' + (v.ContentDocumentId == docId));
}
out.add('documents ' + [SELECT COUNT() FROM ContentDocument] + ' versions ' + [SELECT COUNT() FROM ContentVersion]);
out.add('latest only ' + [SELECT COUNT() FROM ContentVersion WHERE IsLatest = true]);
for (String s : out) System.debug(s);
