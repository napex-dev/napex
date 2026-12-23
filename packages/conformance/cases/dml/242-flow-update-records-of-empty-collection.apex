// Flow Update Records of a collection variable with no record: a Get Records that matched nothing, and a collection that was never assigned. Does the flow go on to the next element?
List<String> out = new List<String>();
Database.SaveResult r1 = Database.insert(new Sb_Flow__c(Name = 'a', Mode__c = 'updempty_get', Note__c = 'orig'), false);
out.add('A get success ' + r1.isSuccess());
if (!r1.isSuccess()) out.add('A get error ' + r1.getErrors()[0].getMessage());
out.add('A get note ' + [SELECT Note__c FROM Sb_Flow__c WHERE Id = :r1.getId()].Note__c);
Database.SaveResult r2 = Database.insert(new Sb_Flow__c(Name = 'b', Mode__c = 'updempty_unset', Note__c = 'orig'), false);
out.add('B unset success ' + r2.isSuccess());
if (!r2.isSuccess()) out.add('B unset error ' + r2.getErrors()[0].getMessage());
else out.add('B unset note ' + [SELECT Note__c FROM Sb_Flow__c WHERE Id = :r2.getId()].Note__c);
for (String s : out) System.debug(s);
