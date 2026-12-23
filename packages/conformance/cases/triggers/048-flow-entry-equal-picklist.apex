// EqualTo in entry conditions on a picklist and on a text, compared as conditions (no formula; an active entry formula
// with a bare picklist does not even deploy). Sb_Chg_Pick: Pick__c = 'Go' OR Pick__c = '3. Done' makes a Task pick:<Name>.
// Sb_Chg_Mix: Other__c not null AND (Watch__c changed OR Other__c = 'x') makes mix:<Name>. Other flows' Tasks are left out.
static void report(String step) {
    List<String> subjects = new List<String>();
    List<Task> tasks = [SELECT Subject FROM Task ORDER BY Subject];
    for (Task t : tasks) if (t.Subject.startsWith('pick:') || t.Subject.startsWith('mix:')) subjects.add(t.Subject);
    System.debug(step + ' ' + subjects);
    delete tasks;
}
Sb_Changed__c p1 = new Sb_Changed__c(Name = 'p1', Pick__c = 'Go');
Sb_Changed__c p2 = new Sb_Changed__c(Name = 'p2', Pick__c = 'go');
Sb_Changed__c p3 = new Sb_Changed__c(Name = 'p3', Pick__c = '3. Done');
Sb_Changed__c p4 = new Sb_Changed__c(Name = 'p4');
Sb_Changed__c p5 = new Sb_Changed__c(Name = 'p5', Pick__c = 'Gone');
Sb_Changed__c m1 = new Sb_Changed__c(Name = 'm1', Other__c = 'X');
Sb_Changed__c m2 = new Sb_Changed__c(Name = 'm2', Other__c = 'xx');
insert new List<Sb_Changed__c>{ p1, p2, p3, p4, p5, m1, m2 };
report('A insert');
update new Sb_Changed__c(Id = p4.Id, Pick__c = 'GO');
report('B p4 GO');
update new Sb_Changed__c(Id = p1.Id, Pick__c = null);
report('C p1 cleared');
