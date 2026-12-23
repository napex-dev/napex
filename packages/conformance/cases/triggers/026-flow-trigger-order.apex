List<String> out = new List<String>();
// Seven before-save flows on Sb_Order__c. Each copies Last__c into its own Seen_ field, then sets Last__c to its name,
// so a Seen_ field names the flow that ran just before. Trigger orders: Zed 1, Ant 10, Bee 10, Mid none, Yak 1001, Cat 1500, Dog 1500.
Sb_Order__c a = new Sb_Order__c(Name = 'A');
insert a;
Sb_Order__c s = [SELECT Last__c, Seen_Zed__c, Seen_Ant__c, Seen_Bee__c, Seen_Mid__c, Seen_Yak__c, Seen_Cat__c, Seen_Dog__c FROM Sb_Order__c WHERE Id = :a.Id];
out.add('A last ' + s.Last__c);
out.add('B zed saw ' + s.Seen_Zed__c);
out.add('C ant saw ' + s.Seen_Ant__c);
out.add('D bee saw ' + s.Seen_Bee__c);
out.add('E mid saw ' + s.Seen_Mid__c);
out.add('F yak saw ' + s.Seen_Yak__c);
out.add('G cat saw ' + s.Seen_Cat__c);
out.add('H dog saw ' + s.Seen_Dog__c);
List<Sb_Order__c> rows = new List<Sb_Order__c>{ new Sb_Order__c(Name = 'B1'), new Sb_Order__c(Name = 'B2') };
insert rows;
for (Sb_Order__c r : [SELECT Name, Last__c, Seen_Dog__c FROM Sb_Order__c WHERE Name LIKE 'B%' ORDER BY Name]) out.add('I ' + r.Name + ' ' + r.Last__c + ' ' + r.Seen_Dog__c);
for (String line : out) System.debug(line);
