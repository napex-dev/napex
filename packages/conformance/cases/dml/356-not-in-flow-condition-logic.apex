// NOT in a flow's condition logic (Sb_Not_Logic). Entry: Mode__c = notlogic AND NOT (Note__c = skip OR Score__c > 5). Get Records, twice:
// Mode__c = nlt AND NOT Note__c = x, then Mode__c = nlt AND NOT Score__c > 5, first by Name. A blank field is the edge of each NOT.
List<String> out = new List<String>();
insert new List<Sb_Flow__c>{
    new Sb_Flow__c(Name = 'a', Mode__c = 'nlt', Note__c = 'x', Score__c = 9),
    new Sb_Flow__c(Name = 'b', Mode__c = 'nlt'),
    new Sb_Flow__c(Name = 'c', Mode__c = 'nlt', Note__c = 'y', Score__c = 1)
};
void run(String label, Sb_Flow__c row) {
    insert row;
    List<Task> made = [SELECT Subject FROM Task WHERE Subject LIKE 'got:%'];
    out.add(label + ' ' + (made.isEmpty() ? 'no flow' : made[0].Subject));
    delete made;
}
run('1 both blank', new Sb_Flow__c(Name = 'r1', Mode__c = 'notlogic'));
run('2 neither met', new Sb_Flow__c(Name = 'r2', Mode__c = 'notlogic', Note__c = 'go', Score__c = 1));
run('3 note met', new Sb_Flow__c(Name = 'r3', Mode__c = 'notlogic', Note__c = 'skip'));
run('4 score met', new Sb_Flow__c(Name = 'r4', Mode__c = 'notlogic', Score__c = 6));
delete [SELECT Id FROM Sb_Flow__c WHERE Mode__c = 'nlt' AND Name = 'b'];
run('5 without the blank row', new Sb_Flow__c(Name = 'r5', Mode__c = 'notlogic'));
for (String s : out) System.debug(s);
