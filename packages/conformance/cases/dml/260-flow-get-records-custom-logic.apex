// Get Records with filterLogic '1 AND (2 OR 3)' (Mode__c = glt, Name = a, Name = b), first record, Name descending. Sb_Get_Logic (Mode__c 'getlogic') makes a Task got:<Name>/<Mode__c> of what it found.
List<String> out = new List<String>();
insert new List<Sb_Flow__c>{
    new Sb_Flow__c(Name = 'a', Mode__c = 'glt'), new Sb_Flow__c(Name = 'b', Mode__c = 'glt'), new Sb_Flow__c(Name = 'c', Mode__c = 'glt'),
    new Sb_Flow__c(Name = 'b', Mode__c = 'other'), new Sb_Flow__c(Name = 'a', Mode__c = 'other')
};
insert new Sb_Flow__c(Name = 'run1', Mode__c = 'getlogic');
for (Task t : [SELECT Subject FROM Task ORDER BY Subject]) out.add('A ' + t.Subject);
delete [SELECT Id FROM Task];
delete [SELECT Id FROM Sb_Flow__c WHERE Mode__c = 'glt' AND Name = 'b'];
insert new Sb_Flow__c(Name = 'run2', Mode__c = 'getlogic');
for (Task t : [SELECT Subject FROM Task ORDER BY Subject]) out.add('B ' + t.Subject);
delete [SELECT Id FROM Task];
delete [SELECT Id FROM Sb_Flow__c WHERE Mode__c = 'glt' AND Name = 'a'];
insert new Sb_Flow__c(Name = 'run3', Mode__c = 'getlogic');
for (Task t : [SELECT Subject FROM Task ORDER BY Subject]) out.add('C ' + t.Subject);
for (String s : out) System.debug(s);
