// A validation rule runs for a record that a trigger's own DML saves: its error is a result or an exception there, and one the trigger does not catch fails the outer row.
Trg_Handler.mode = 'rulePasses';
insert new Sb_Trig__c(Code__c = 'P');
System.debug('1 rules saved ' + [SELECT COUNT() FROM Sb_Rule__c WHERE Name = 'from P']);

Trg_Handler.mode = 'ruleResult';
insert new Sb_Trig__c(Code__c = 'R');
System.debug('2 rules saved ' + [SELECT COUNT() FROM Sb_Rule__c WHERE Name = 'from R']);

Trg_Handler.mode = 'ruleCaught';
insert new Sb_Trig__c(Code__c = 'C');
System.debug('3 rules saved ' + [SELECT COUNT() FROM Sb_Rule__c WHERE Name = 'from C'] + ' trigs ' + [SELECT COUNT() FROM Sb_Trig__c WHERE Code__c = 'C']);

Trg_Handler.mode = 'ruleThrows';
Database.SaveResult r = Database.insert(new Sb_Trig__c(Code__c = 'T'), false);
System.debug('4 outer ' + r.isSuccess() + ' ' + r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getFields() + ' | ' + r.getErrors()[0].getMessage());
try { insert new Sb_Trig__c(Code__c = 'T'); System.debug('5 ok'); }
catch (DmlException e) { System.debug('5 ' + e.getDmlType(0) + ' | ' + e.getDmlFieldNames(0) + ' | ' + e.getMessage()); }
System.debug('5 rules saved ' + [SELECT COUNT() FROM Sb_Rule__c WHERE Name = 'from T'] + ' trigs ' + [SELECT COUNT() FROM Sb_Trig__c WHERE Code__c = 'T']);
