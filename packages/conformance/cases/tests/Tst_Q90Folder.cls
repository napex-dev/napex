@IsTest
private class Tst_Q90Folder {
    @IsTest
    static void folderName() {
        List<String> out = new List<String>();
        for (Folder f : [SELECT Id, Name, DeveloperName FROM Folder WHERE Type = 'EmailTemplate' AND DeveloperName = 'Sb_Lightning']) {
            EmailTemplate t = new EmailTemplate(Name = 'Q90 shared', DeveloperName = 'Q90_shared', TemplateType = 'custom', UiType = 'SFX', FolderId = f.Id, IsActive = true, Subject = 's');
            insert t;
            EmailTemplate read = [SELECT FolderName, FolderId FROM EmailTemplate WHERE Id = :t.Id];
            out.add('shared ' + read.FolderName + ' ' + (read.FolderId == f.Id));
            EmailTemplate shared = new EmailTemplate(Name = 'Q90 public', DeveloperName = 'Q90_public', TemplateType = 'custom', UiType = 'SFX', FolderId = UserInfo.getOrganizationId(), IsActive = true, Subject = 's');
            insert shared;
            out.add('lightning in the org folder ' + [SELECT FolderName FROM EmailTemplate WHERE Id = :shared.Id].FolderName);
        }
        System.assertEquals('', String.join(out, '\n'));
    }
}
