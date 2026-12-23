List<String> out = new List<String>();
insert new List<Sb_Flow__c>{
  new Sb_Flow__c(Name = 'a', Mode__c = 'seed', Score__c = 5, Note__c = 'x'),
  new Sb_Flow__c(Name = 'b', Mode__c = 'seed', Score__c = 1, Note__c = 'yes'),
  new Sb_Flow__c(Name = 'c', Mode__c = 'seed', Score__c = 1.5, Note__c = 'x'),
  new Sb_Flow__c(Name = 'd', Mode__c = 'seed', Note__c = 'YES'),
  new Sb_Flow__c(Name = 'e', Mode__c = 'seed', Score__c = 0, Note__c = 'no')
};
Integer d0 = Limits.getDmlStatements();
insert new Sb_Flow__c(Name = 'run', Mode__c = 'loop');
out.add('A dml by the insert and the loop ' + (Limits.getDmlStatements() - d0));
for (Task t : [SELECT Subject, Description FROM Task ORDER BY Subject]) out.add('B task ' + t.Subject + ' ' + t.Description);
delete [SELECT Id FROM Task];
insert new Sb_Flow__c(Name = 'quiet', Mode__c = 'other');
out.add('C other mode: tasks ' + [SELECT COUNT() FROM Task]);
for (String s : out) System.debug(s);
