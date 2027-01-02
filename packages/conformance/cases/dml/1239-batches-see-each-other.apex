// What a batch's trigger changes of a later batch, and a save of more than 200 rows from inside the first batch.
Dml_Batch.reset();
List<Sb_Keyed__c> rows = Dml_Batch.keyed('r', 250);
Dml_Batch.touches.put('r010', 'r240');
insert rows;
Dml_Batch.touches.put('r010', 'r240');
List<Sb_Keyed__c> plain = new List<Sb_Keyed__c>();
for (Sb_Keyed__c r : rows) plain.add(new Sb_Keyed__c(Id = r.Id, Num__c = 1));
update plain;
System.debug([SELECT Note__c FROM Sb_Keyed__c WHERE Code__c = 'r240'].Note__c);
Dml_Batch.touches.put('r240', 'r010');
update plain;
System.debug([SELECT Note__c FROM Sb_Keyed__c WHERE Code__c = 'r010'].Note__c);
System.debug('--- 250 more from the first batch');
Dml_Batch.makes.put('r010', 250);
update plain;
