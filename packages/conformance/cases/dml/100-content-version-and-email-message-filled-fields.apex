List<String> out = new List<String>();
ContentVersion cv = new ContentVersion(Title = 'Doc', PathOnClient = 'doc.txt', VersionData = Blob.valueOf('hello'));
out.add('before ' + cv.ContentDocumentId);
try {
  insert cv;
  out.add('after insert in memory ' + (cv.ContentDocumentId != null));
  ContentVersion r = [SELECT Id, ContentDocumentId, Title, VersionNumber, IsLatest, ContentSize, FileType, FileExtension FROM ContentVersion WHERE Id = :cv.Id];
  out.add('read back ' + String.valueOf(r.ContentDocumentId).startsWith('069') + ' ' + r.Title + ' ' + r.VersionNumber + ' ' + r.IsLatest + ' ' + r.ContentSize + ' ' + r.FileType + ' ' + r.FileExtension);
  out.add('document rows ' + [SELECT COUNT() FROM ContentDocument]);
  ContentDocument d = [SELECT Id, Title, LatestPublishedVersionId, FileType FROM ContentDocument WHERE Id = :r.ContentDocumentId];
  out.add('document ' + d.Title + ' ' + (d.LatestPublishedVersionId == r.Id) + ' ' + d.FileType);
  ContentVersion v2 = new ContentVersion(ContentDocumentId = r.ContentDocumentId, Title = 'Doc v2', PathOnClient = 'doc.txt', VersionData = Blob.valueOf('again'));
  insert v2;
  out.add('second version ' + [SELECT VersionNumber FROM ContentVersion WHERE Id = :v2.Id].VersionNumber + ' ' + [SELECT COUNT() FROM ContentDocument]);
} catch (Exception e) { out.add('content version ' + e.getTypeName() + ' ' + e.getMessage()); }
try { insert new ContentVersion(Title = 'NoData', PathOnClient = 'x.txt'); out.add('no data ok'); } catch (Exception e) { out.add('no data ' + e.getTypeName() + ' ' + e.getMessage()); }
EmailMessage em = new EmailMessage(Subject = 'Hi', TextBody = 'Body', FromAddress = 'a@example.com', ToAddress = 'b@example.com');
out.add('email before ' + em.Status);
try {
  insert em;
  out.add('email in memory ' + em.Status);
  EmailMessage r = [SELECT Status, Incoming, MessageDate, HasAttachment FROM EmailMessage WHERE Id = :em.Id];
  out.add('email read back ' + r.Status + ' ' + r.Incoming + ' ' + (r.MessageDate != null) + ' ' + r.HasAttachment);
} catch (Exception e) { out.add('email ' + e.getTypeName() + ' ' + e.getMessage()); }
EmailMessage sent = new EmailMessage(Subject = 'S', Status = '3');
try { insert sent; out.add('status 3 ' + [SELECT Status FROM EmailMessage WHERE Id = :sent.Id].Status); } catch (Exception e) { out.add('status 3 ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
