List<String> out = new List<String>();
List<Sb_Flow__c> many = new List<Sb_Flow__c>();
for (Integer i = 0; i < 200; i++) many.add(new Sb_Flow__c(Name = 'row' + String.valueOf(1000 + i), Mode__c = 'bulkact'));
Integer d0 = Limits.getDmlStatements();
insert many;
out.add('A calls ' + Dml_BulkAct.calls + ', inputs ' + Dml_BulkAct.inputs + ', dml ' + (Limits.getDmlStatements() - d0));
out.add('B tasks ' + [SELECT COUNT() FROM Task]);
out.add('C first ' + [SELECT Subject FROM Task ORDER BY Subject LIMIT 1].Subject);
for (String s : out) System.debug(s);
