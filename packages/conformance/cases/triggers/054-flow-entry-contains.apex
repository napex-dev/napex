// Contains in entry conditions. Sb_Entry_Contains: Watch__c Contains 'ab' AND Other__c = 'co' (the gate) makes a Task co:<Name>.
// Case, the start, the middle, the end, an empty or null Watch__c are the cases to pin down. Other flows' Tasks are left out.
static void report(String step) {
    List<String> subjects = new List<String>();
    List<Task> tasks = [SELECT Subject FROM Task ORDER BY Subject];
    for (Task t : tasks) if (t.Subject.startsWith('co:')) subjects.add(t.Subject);
    System.debug(step + ' ' + subjects);
    delete tasks;
}
Sb_Changed__c a = new Sb_Changed__c(Name = 'a', Other__c = 'co', Watch__c = 'ab');
Sb_Changed__c b = new Sb_Changed__c(Name = 'b', Other__c = 'co', Watch__c = 'xxABxx');
Sb_Changed__c c = new Sb_Changed__c(Name = 'c', Other__c = 'co', Watch__c = 'a b');
Sb_Changed__c d = new Sb_Changed__c(Name = 'd', Other__c = 'co');
Sb_Changed__c e = new Sb_Changed__c(Name = 'e', Other__c = 'co', Watch__c = '');
Sb_Changed__c f = new Sb_Changed__c(Name = 'f', Other__c = 'other', Watch__c = 'ab');
Sb_Changed__c g = new Sb_Changed__c(Name = 'g', Other__c = 'co', Watch__c = 'xab');
Sb_Changed__c h = new Sb_Changed__c(Name = 'h', Other__c = 'co', Watch__c = 'abx');
insert new List<Sb_Changed__c>{ a, b, c, d, e, f, g, h };
report('A insert');
update new Sb_Changed__c(Id = c.Id, Watch__c = 'cab');
report('B c cab');
update new Sb_Changed__c(Id = a.Id, Watch__c = null);
report('C a cleared');
