List<String> out = new List<String>();
Sb_Parent__c p = new Sb_Parent__c(Name = 'F');
insert p;
ContentVersion a = new ContentVersion(Title = 'same', PathOnClient = 'same.txt', VersionData = Blob.valueOf('a'), FirstPublishLocationId = p.Id);
ContentVersion b = new ContentVersion(Title = 'same', PathOnClient = 'same.txt', VersionData = Blob.valueOf('b'), FirstPublishLocationId = p.Id);
ContentVersion n = new ContentVersion(Title = 'none', PathOnClient = 'n.txt', VersionData = Blob.valueOf('c'));
insert new List<ContentVersion>{ a, b, n };
out.add('links on parent ' + [SELECT COUNT() FROM ContentDocumentLink WHERE LinkedEntityId = :p.Id]);
for (ContentVersion v : [SELECT Id, ContentDocumentId, FirstPublishLocationId FROM ContentVersion WHERE Id IN :new List<Id>{ a.Id, n.Id } ORDER BY Title DESC]) {
    List<String> links = new List<String>();
    for (ContentDocumentLink l : [SELECT LinkedEntityId, ShareType, Visibility FROM ContentDocumentLink WHERE ContentDocumentId = :v.ContentDocumentId ORDER BY ShareType]) {
        links.add((l.LinkedEntityId == p.Id ? 'parent' : l.LinkedEntityId == UserInfo.getUserId() ? 'user' : String.valueOf(l.LinkedEntityId.getSObjectType())) + ' ' + l.ShareType + ' ' + l.Visibility);
    }
    out.add((v.Id == a.Id ? 'with location' : 'without location') + ' firstPublish ' + (v.FirstPublishLocationId == p.Id ? 'parent' : v.FirstPublishLocationId == UserInfo.getUserId() ? 'user' : String.valueOf(v.FirstPublishLocationId)) + ' links ' + links);
}
Sb_Parent__c q = [SELECT Id, (SELECT ContentDocumentId FROM ContentDocumentLinks) FROM Sb_Parent__c WHERE Id = :p.Id];
out.add('child relationship ' + q.ContentDocumentLinks.size());
Id da = [SELECT ContentDocumentId FROM ContentVersion WHERE Id = :a.Id].ContentDocumentId;
insert new ContentVersion(ContentDocumentId = da, Title = 'same2', PathOnClient = 's.txt', VersionData = Blob.valueOf('z'));
out.add('links after new version ' + [SELECT COUNT() FROM ContentDocumentLink WHERE ContentDocumentId = :da]);
try { insert new ContentVersion(Title = 'bad', PathOnClient = 'b.txt', VersionData = Blob.valueOf('x'), FirstPublishLocationId = '001000000000001AAA'); out.add('bad target ok'); }
catch (Exception e) { out.add('bad target ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
