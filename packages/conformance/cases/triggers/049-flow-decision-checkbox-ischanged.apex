// The before-save flow Sb_Chg_Decide: Decision Flag_Check sets Branch__c to true, false or none by `$Record.Flag__c EqualTo true/false`
// (a checkbox, default false); then Decision Watch_Check sets Seen__c to changed, same or neither by `$Record.Watch__c IsChanged true/false`.
static String row(Id id) {
    Sb_Changed__c r = [SELECT Name, Flag__c, Branch__c, Seen__c FROM Sb_Changed__c WHERE Id = :id];
    return r.Name + ' flag=' + r.Flag__c + ' branch=' + r.Branch__c + ' seen=' + r.Seen__c;
}
Sb_Changed__c a = new Sb_Changed__c(Name = 'a', Watch__c = 'one');
Sb_Changed__c b = new Sb_Changed__c(Name = 'b', Flag__c = true);
insert new List<Sb_Changed__c>{ a, b };
System.debug('A ' + row(a.Id));
System.debug('A ' + row(b.Id));
Sb_Changed__c c = new Sb_Changed__c(Name = 'c');
c.Flag__c = null;
try {
    insert c;
    System.debug('B ' + row(c.Id));
} catch (DmlException e) {
    System.debug('B refused ' + e.getDmlType(0) + ' ' + e.getDmlMessage(0));
}
update new Sb_Changed__c(Id = a.Id, Watch__c = 'ONE');
System.debug('C case only ' + row(a.Id));
update new Sb_Changed__c(Id = a.Id, Watch__c = 'two');
System.debug('D changed ' + row(a.Id));
update new Sb_Changed__c(Id = a.Id, Name = 'a2');
System.debug('E renamed ' + row(a.Id));
update new Sb_Changed__c(Id = b.Id, Flag__c = false);
System.debug('F b unflagged ' + row(b.Id));
Sb_Changed__c nulled = new Sb_Changed__c(Id = b.Id);
nulled.Flag__c = null;
try {
    update nulled;
    System.debug('G ' + row(b.Id));
} catch (DmlException e) {
    System.debug('G refused ' + e.getDmlType(0) + ' ' + e.getDmlMessage(0) + ' ' + e.getDmlFieldNames(0));
}
