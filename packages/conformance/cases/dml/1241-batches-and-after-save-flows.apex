// 450 rows that start an after-save flow which makes a Task each: when the flow runs among the triggers of the batches, and the size of the Tasks' own runs. Then with allOrNone false and a refused row.
List<Sb_Flowed__c> rows = new List<Sb_Flowed__c>();
for (Integer i = 0; i < 450; i++) rows.add(new Sb_Flowed__c(Name = Dml_Batch.code('f', i), Active__c = true, Level__c = 0));
insert rows;
Dml_Batch.reset();
Dml_Batch.limitsToo = true;
for (Sb_Flowed__c r : rows) r.Level__c = 1;
update rows;
System.debug('tasks ' + [SELECT COUNT() FROM Task WHERE Subject LIKE 'flow:f%']);
Dml_Batch.runs = 0;
Dml_Batch.failAfter.add('f250');
for (Sb_Flowed__c r : rows) r.Level__c = 2;
Dml_Batch.failures('partial', Database.update(rows, false));
System.debug('tasks ' + [SELECT COUNT() FROM Task WHERE Subject LIKE 'flow:f%']);
