// After-save flows on Sb_Changed__c, each making a Task `<flow>:<Name>` when its entry conditions admit the row:
// chg_on (IsChanged Watch__c true), chg_off (IsChanged false), null_on (IsNull Watch__c true), null_off (IsNull false),
// mix (1 AND (2 OR 3): Other__c IsNull false, Watch__c IsChanged true, Other__c = 'x'),
// met (IsNull Watch__c false, only when the record is updated to meet the conditions).
// After each save the Tasks are listed and deleted.
static void report(String step) {
    List<String> subjects = new List<String>();
    List<Task> tasks = [SELECT Subject FROM Task ORDER BY Subject];
    for (Task t : tasks) subjects.add(t.Subject);
    System.debug(step + ' ' + subjects);
    delete tasks;
}
Sb_Changed__c a = new Sb_Changed__c(Name = 'a', Watch__c = 'one', Other__c = 'o');
Sb_Changed__c b = new Sb_Changed__c(Name = 'b');
Sb_Changed__c c = new Sb_Changed__c(Name = 'c', Watch__c = '', Other__c = 'x');
insert new List<Sb_Changed__c>{ a, b, c };
report('A insert');
update new Sb_Changed__c(Id = a.Id, Watch__c = 'two');
report('B a changes');
update new Sb_Changed__c(Id = a.Id, Other__c = 'p');
report('C a keeps');
update new Sb_Changed__c(Id = a.Id, Watch__c = 'TWO');
report('D a changes case');
update new Sb_Changed__c(Id = b.Id, Watch__c = 'set');
report('E b set');
update new Sb_Changed__c(Id = b.Id, Watch__c = null);
report('F b cleared');
update new Sb_Changed__c(Id = c.Id, Watch__c = '');
report('G c empty again');
update new Sb_Changed__c(Id = c.Id, Watch__c = 'z', Other__c = null);
report('H c set, other cleared');
