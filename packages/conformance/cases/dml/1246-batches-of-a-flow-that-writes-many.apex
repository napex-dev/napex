// One interview whose Update Records meets 250 rows, and one whose Delete Records is given 250: the trigger runs of a flow's own save.
List<Sb_Flow__c> rows = new List<Sb_Flow__c>();
for (Integer i = 0; i < 250; i++) rows.add(new Sb_Flow__c(Name = Dml_Batch.code('f', i), Mode__c = 't_many'));
insert rows;
List<Task> tasks = new List<Task>();
for (Integer i = 0; i < 250; i++) tasks.add(new Task(Subject = 'del'));
insert tasks;
Dml_Batch.reset();
insert new Sb_Flow__c(Name = 'starts', Mode__c = 'updf_many');
System.debug('updated ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Note__c = 'upd']);
insert new Sb_Flow__c(Name = 'seed', Mode__c = 'seed');
insert new Sb_Flow__c(Name = 'starts', Mode__c = 'updel');
System.debug('tasks ' + [SELECT COUNT() FROM Task WHERE Subject = 'del']);
