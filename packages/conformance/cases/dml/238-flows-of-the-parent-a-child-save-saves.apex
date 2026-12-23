// A child's change that moves a roll-up saves the parent (cases dml/150-154). Sb_Roll__c named revparent has an update before-save flow Sb_Rev_Parent_Before
// (sets Note__c to 'before ran') and an update after-save flow Sb_Rev_Parent_After (makes the Task parent:<Sum__c>). Do the parent's flows run for the save the child causes?
List<String> out = new List<String>();
Sb_RollTop__c top = new Sb_RollTop__c(Name = 'T');
insert top;
Sb_Roll__c roll = new Sb_Roll__c(Name = 'revparent', Top__c = top.Id);
insert roll;
out.add('A after insert of the parent: tasks ' + [SELECT COUNT() FROM Task] + ', note ' + [SELECT Note__c FROM Sb_Roll__c WHERE Id = :roll.Id].Note__c);
insert new Sb_RollKid__c(Roll__c = roll.Id, Amount__c = 5);
Sb_Roll__c after = [SELECT Sum__c, Note__c FROM Sb_Roll__c WHERE Id = :roll.Id];
out.add('B after the child: sum ' + after.Sum__c + ', note ' + after.Note__c);
List<String> subjects = new List<String>();
for (Task t : [SELECT Subject FROM Task ORDER BY Subject]) subjects.add(t.Subject);
out.add('C tasks ' + subjects);
for (String s : out) System.debug(s);
