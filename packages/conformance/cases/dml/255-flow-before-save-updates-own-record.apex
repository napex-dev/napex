// A before-save flow on Sb_Quiet__c, run on create, whose Update Records element updates $Record (Name = Code__c). The record has no Id yet. Does the insert succeed, and is the name the flow set stored?
List<String> out = new List<String>();
Database.SaveResult r = Database.insert(new Sb_Quiet__c(Name = 'given', Code__c = 'from-flow'), false);
out.add('A success ' + r.isSuccess());
if (!r.isSuccess()) out.add('A error ' + r.getErrors()[0].getMessage());
else out.add('A name ' + [SELECT Name FROM Sb_Quiet__c WHERE Id = :r.getId()].Name);
Integer d0 = Limits.getDmlStatements();
List<Sb_Quiet__c> rows = new List<Sb_Quiet__c>{ new Sb_Quiet__c(Name = 'g1', Code__c = 'c1'), new Sb_Quiet__c(Name = 'g2', Code__c = 'c2') };
insert rows;
out.add('B dml ' + (Limits.getDmlStatements() - d0));
for (Sb_Quiet__c q : [SELECT Name FROM Sb_Quiet__c WHERE Id IN :rows ORDER BY Name]) out.add('B name ' + q.Name);
for (String s : out) System.debug(s);
