// Saving text: '' on a hierarchy custom setting and a regular object, and spaces around a ContentVersion Title and custom text fields.
Sb_Hier__c s = new Sb_Hier__c(SetupOwnerId = UserInfo.getOrganizationId(), Note__c = '');
insert s;
System.debug('setting insert: ' + (Sb_Hier__c.getOrgDefaults().Note__c == null ? 'null' : '[' + Sb_Hier__c.getOrgDefaults().Note__c + ']'));
System.debug('setting query: ' + ([SELECT Note__c FROM Sb_Hier__c LIMIT 1].Note__c == null ? 'null' : 'not null'));
s.Note__c = 'x';
update s;
s.Note__c = '';
update s;
System.debug('setting update: ' + (Sb_Hier__c.getOrgDefaults().Note__c == null ? 'null' : 'not null'));
s.Note__c = '  padded  ';
update s;
System.debug('setting spaces: [' + Sb_Hier__c.getOrgDefaults().Note__c + ']');
delete s;

Sb_Rec__c r = new Sb_Rec__c(Name = 'r', Note__c = '');
insert r;
System.debug('object empty: ' + ([SELECT Note__c FROM Sb_Rec__c WHERE Id = :r.Id].Note__c == null ? 'null' : 'not null'));
r.Note__c = '  padded  ';
update r;
System.debug('object spaces: [' + [SELECT Note__c FROM Sb_Rec__c WHERE Id = :r.Id].Note__c + ']');
Sb_Rec__c n = new Sb_Rec__c(Name = '  named  ', Note__c = '   ');
insert n;
Sb_Rec__c nb = [SELECT Name, Note__c FROM Sb_Rec__c WHERE Id = :n.Id];
System.debug('object name: [' + nb.Name + '] blank: ' + (nb.Note__c == null ? 'null' : '[' + nb.Note__c + ']'));

ContentVersion cv = new ContentVersion(Title = ' Doc - Test - ', PathOnClient = 'a.txt', VersionData = Blob.valueOf('d'));
insert cv;
System.debug('title: [' + [SELECT Title FROM ContentVersion WHERE Id = :cv.Id].Title + ']');
ContentVersion e = new ContentVersion(Title = '', PathOnClient = 'b.txt', VersionData = Blob.valueOf('d'));
insert e;
System.debug('empty title: [' + [SELECT Title FROM ContentVersion WHERE Id = :e.Id].Title + ']');
