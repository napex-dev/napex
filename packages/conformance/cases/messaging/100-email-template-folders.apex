List<String> out = new List<String>();
Id uid = UserInfo.getUserId();
out.add('folder types ' + [SELECT COUNT() FROM Folder WHERE Type = 'Email' AND IsReadonly = false] + ' ' + ([SELECT COUNT() FROM Folder WHERE Type = 'Email'] > 0));
try {
  EmailTemplate t = new EmailTemplate(Name = 'Tmpl', DeveloperName = 'Sb_Tmpl', TemplateType = 'text', FolderId = uid, Subject = 'Hello', Body = 'Body');
  insert t;
  EmailTemplate r = [SELECT Name, FolderId, Folder.Name, FolderName, TemplateType, Subject FROM EmailTemplate WHERE Id = :t.Id];
  out.add('in user folder ' + (r.FolderId == uid) + ' ' + r.TemplateType + ' ' + r.Subject + ' [' + r.FolderName + ']');
  out.add('where folder ' + [SELECT COUNT() FROM EmailTemplate WHERE FolderId = :uid]);
  out.add('where folder name ' + [SELECT COUNT() FROM EmailTemplate WHERE Folder.Name = :r.Folder.Name]);
  Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
  m.setTemplateId(t.Id);
  m.setTargetObjectId(uid);
  m.setSaveAsActivity(false);
  out.add('template set ' + m.getTemplateId().equals(t.Id));
  delete t;
} catch (Exception e) { out.add('template ' + e.getTypeName() + ' ' + e.getMessage()); }
List<EmailTemplate> existing = [SELECT DeveloperName, Folder.Name, Folder.Type, Folder.DeveloperName FROM EmailTemplate ORDER BY DeveloperName];
out.add('existing templates ' + existing.size());
for (EmailTemplate t : existing) out.add('existing ' + t.DeveloperName + ' ' + t.Folder.Type);
for (String s : out) System.debug(s);
