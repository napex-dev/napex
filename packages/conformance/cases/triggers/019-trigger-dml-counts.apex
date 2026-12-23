Trg_Handler.mode = 'child';
Integer s0 = Limits.getDmlStatements();
Integer r0 = Limits.getDmlRows();
Integer q0 = Limits.getQueries();
insert new List<Sb_Trig__c>{ new Sb_Trig__c(Code__c = 'A'), new Sb_Trig__c(Code__c = 'B') };
System.debug('statements=' + (Limits.getDmlStatements() - s0) + ' rows=' + (Limits.getDmlRows() - r0) + ' queries=' + (Limits.getQueries() - q0));
