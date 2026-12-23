List<String> out = new List<String>();
Savepoint sp = Database.setSavepoint();
insert new Sb_Flow__c(Name = 'r', Mode__c = 'formula', Note__c = 'n', Score__c = 1);
for (Task t : [SELECT Subject FROM Task ORDER BY Subject]) out.add('A before rollback ' + t.Subject);
Database.rollback(sp);
out.add('B after rollback ' + [SELECT COUNT() FROM Task] + ' ' + [SELECT COUNT() FROM Sb_Flow__c]);
for (Task t : [SELECT Subject FROM Task ORDER BY Subject]) out.add('C left ' + t.Subject);
for (String s : out) System.debug(s);
