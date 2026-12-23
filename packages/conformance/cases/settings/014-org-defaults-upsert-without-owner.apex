List<String> out = new List<String>();
delete [SELECT Id FROM Sb_Hier__c];
Sb_Hier__c s = Sb_Hier__c.getOrgDefaults();
out.add('fresh id ' + s.Id + ' owner ' + s.SetupOwnerId);
s.Note__c = 'one';
upsert s;
out.add('saved id ' + (s.Id != null) + ' owner is org ' + (s.SetupOwnerId == UserInfo.getOrganizationId()) + ' owner null ' + (s.SetupOwnerId == null));
Sb_Hier__c d = Sb_Hier__c.getOrgDefaults();
out.add('defaults ' + d.Note__c + ' same row ' + (d.Id == s.Id));
out.add('instance ' + Sb_Hier__c.getInstance().Note__c);
Sb_Hier__c row = [SELECT SetupOwnerId, Note__c FROM Sb_Hier__c LIMIT 1];
out.add('row owner is org ' + (row.SetupOwnerId == UserInfo.getOrganizationId()) + ' note ' + row.Note__c);
Sb_Hier__c s2 = Sb_Hier__c.getOrgDefaults();
s2.Note__c = 'two';
upsert s2;
out.add('rows ' + [SELECT COUNT() FROM Sb_Hier__c] + ' defaults ' + Sb_Hier__c.getOrgDefaults().Note__c);
Sb_Hier__c plain = new Sb_Hier__c(Note__c = 'plain');
try { insert plain; out.add('plain with org row ok owner is org ' + (plain.SetupOwnerId == UserInfo.getOrganizationId())); }
catch (DmlException e) { out.add('plain with org row ' + e.getDmlStatusCode(0) + ' ' + e.getDmlMessage(0).replaceAll('a[0-9A-Za-z]{17}', '<id>')); }
delete [SELECT Id FROM Sb_Hier__c];
Sb_Hier__c fresh = new Sb_Hier__c(Note__c = 'fresh');
try { insert fresh; out.add('plain without org row ok owner is org ' + ([SELECT SetupOwnerId FROM Sb_Hier__c WHERE Id = :fresh.Id].SetupOwnerId == UserInfo.getOrganizationId()) + ' defaults ' + Sb_Hier__c.getOrgDefaults().Note__c); }
catch (DmlException e) { out.add('plain without org row ' + e.getDmlStatusCode(0) + ' ' + e.getDmlMessage(0)); }
delete [SELECT Id FROM Sb_Hier__c];
for (String x : out) System.debug(x);
