// NotEqualTo in entry conditions. Sb_Entry_Ne: Watch__c NotEqualTo 'one' AND Other__c = 'ne' (the gate) makes a Task ne:<Name>.
// A text compares without regard to case; a null or empty Watch__c is the case to pin down. Other flows' Tasks are left out.
static void report(String step) {
    List<String> subjects = new List<String>();
    List<Task> tasks = [SELECT Subject FROM Task ORDER BY Subject];
    for (Task t : tasks) if (t.Subject.startsWith('ne:')) subjects.add(t.Subject);
    System.debug(step + ' ' + subjects);
    delete tasks;
}
Sb_Changed__c a = new Sb_Changed__c(Name = 'a', Other__c = 'ne', Watch__c = 'one');
Sb_Changed__c b = new Sb_Changed__c(Name = 'b', Other__c = 'ne', Watch__c = 'ONE');
Sb_Changed__c c = new Sb_Changed__c(Name = 'c', Other__c = 'ne', Watch__c = 'two');
Sb_Changed__c d = new Sb_Changed__c(Name = 'd', Other__c = 'ne');
Sb_Changed__c e = new Sb_Changed__c(Name = 'e', Other__c = 'ne', Watch__c = '');
Sb_Changed__c f = new Sb_Changed__c(Name = 'f', Other__c = 'other', Watch__c = 'two');
insert new List<Sb_Changed__c>{ a, b, c, d, e, f };
report('A insert');
update new Sb_Changed__c(Id = a.Id, Watch__c = 'three');
report('B a three');
update new Sb_Changed__c(Id = c.Id, Watch__c = null);
report('C c cleared');
update new Sb_Changed__c(Id = c.Id, Watch__c = 'One');
report('D c One');
