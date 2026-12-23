List<String> out = new List<String>();
insert new Sb_Flow__c(Name = 'seedrow', Mode__c = 'seed', Note__c = 'original');
insert new List<Task>{ new Task(Subject = 'del'), new Task(Subject = 'del'), new Task(Subject = 'keep') };
Integer d0 = Limits.getDmlStatements();
insert new Sb_Flow__c(Name = 'run', Mode__c = 'updel');
out.add('A dml by the insert and the flow ' + (Limits.getDmlStatements() - d0));
out.add('B seed note ' + [SELECT Note__c FROM Sb_Flow__c WHERE Name = 'seedrow'].Note__c);
out.add('C tasks left ' + [SELECT COUNT() FROM Task] + ' ' + [SELECT Subject FROM Task LIMIT 1]?.Subject);
for (String s : out) System.debug(s);
