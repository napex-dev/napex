// Sb_Rev_Bulk, Mode rev_bulkcaught: the same Create Records, with a fault connector to a Create Records of a Task "fault:<Name>". Of three rows saved together
// (the second's Note is over forty characters), which interviews take the fault connector, and do the other two interviews' creates happen?
List<String> out = new List<String>();
String tooLong = 'this note is much longer than the forty characters of Mode';
insert new List<Sb_Flow__c>{
    new Sb_Flow__c(Name = 'b1', Mode__c = 'rev_bulkcaught', Note__c = 'ok1'),
    new Sb_Flow__c(Name = 'b2', Mode__c = 'rev_bulkcaught', Note__c = tooLong),
    new Sb_Flow__c(Name = 'b3', Mode__c = 'rev_bulkcaught', Note__c = 'ok3')
};
List<String> tasks = new List<String>();
for (Task t : [SELECT Subject FROM Task ORDER BY Subject]) tasks.add(t.Subject);
out.add('A tasks ' + tasks);
out.add('B made ok1 ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Mode__c = 'ok1'] + ', ok3 ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Mode__c = 'ok3']);
out.add('C rows ' + [SELECT COUNT() FROM Sb_Flow__c]);
for (String s : out) System.debug(s);
