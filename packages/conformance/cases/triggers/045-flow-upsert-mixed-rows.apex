List<String> out = new List<String>();
Sb_Entry__c old = new Sb_Entry__c(Name = 'old');
insert old;
update new Sb_Entry__c(Id = old.Id, OnCreate__c = null, OnUpdate__c = null, OnBoth__c = null);
List<Sb_Entry__c> rows = new List<Sb_Entry__c>{ new Sb_Entry__c(Id = old.Id, Name = 'old2', OnCreate__c = null, OnUpdate__c = null, OnBoth__c = null), new Sb_Entry__c(Name = 'fresh') };
Database.UpsertResult[] res = Database.upsert(rows);
for (Integer i = 0; i < res.size(); i++) out.add('A result ' + i + ' created=' + res[i].isCreated());
for (Sb_Entry__c x : [SELECT Name, OnCreate__c, OnUpdate__c, OnBoth__c FROM Sb_Entry__c ORDER BY Name]) out.add('B ' + x.Name + ' create=' + x.OnCreate__c + ' update=' + x.OnUpdate__c + ' both=' + x.OnBoth__c);
for (String s : out) System.debug(s);
