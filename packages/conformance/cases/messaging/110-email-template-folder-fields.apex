List<String> out = new List<String>();
Id uid = UserInfo.getUserId();
EmailTemplate t = new EmailTemplate(Name = 'Tmpl', DeveloperName = 'Sb_Tmpl', TemplateType = 'text', FolderId = uid, Subject = 'Hello', Body = 'Body');
insert t;
EmailTemplate r = [SELECT FolderId, Folder.Name, Folder.Type, Folder.DeveloperName, FolderName FROM EmailTemplate WHERE Id = :t.Id];
out.add('new: folderId=user ' + (r.FolderId == uid) + ' folderName=' + r.FolderName + ' Folder.Name=' + r.Folder.Name + ' Folder.Type=' + r.Folder.Type + ' Folder.DeveloperName=' + r.Folder.DeveloperName);
for (EmailTemplate e : [SELECT DeveloperName, FolderId, Folder.Name, Folder.Type, Folder.DeveloperName, FolderName FROM EmailTemplate WHERE Id != :t.Id ORDER BY DeveloperName]) {
  out.add('existing ' + e.DeveloperName + ': folderId=' + String.valueOf(e.FolderId).left(3) + ' Folder.Name=' + e.Folder.Name + ' Folder.Type=' + e.Folder.Type + ' Folder.DeveloperName=' + e.Folder.DeveloperName + ' FolderName=' + e.FolderName);
}
for (Folder f : [SELECT Name, Type, DeveloperName FROM Folder WHERE Type = 'Email' ORDER BY Name]) out.add('folder ' + f.Name + ' ' + f.Type + ' ' + f.DeveloperName);
for (String s : out) System.debug(s);
