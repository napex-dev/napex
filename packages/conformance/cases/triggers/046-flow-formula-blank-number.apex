List<String> out = new List<String>();
insert new List<Sb_Entry__c>{ new Sb_Entry__c(Name = 'blank'), new Sb_Entry__c(Name = 'zero', Amount__c = 0), new Sb_Entry__c(Name = 'three', Amount__c = 3) };
for (Sb_Entry__c x : [SELECT Name, Blank__c FROM Sb_Entry__c ORDER BY Name]) out.add('A ' + x.Name + ' blank=' + x.Blank__c);
for (String s : out) System.debug(s);
