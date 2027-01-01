// Which of two refused parent references of one row a save reports: every pair of six lookups without a field, every pair of refusals, and every pair of key fields, neither parent there or two records each.
Sb_Keyed__c a = new Sb_Keyed__c(Name = 'a', Ext__c = 'A', Code__c = 'twice', Num__c = 1.5, Solo__c = 'sa');
Sb_Keyed__c b = new Sb_Keyed__c(Name = 'b', Ext__c = 'B', Code__c = 'twice', Num__c = 2, Solo__c = 'sb');
Sb_Keyed__c c = new Sb_Keyed__c(Name = 'c', Ext__c = 'C', Code__c = 'once');
insert new List<Sb_Keyed__c>{ a, b, c };

List<String> lookups = new List<String>{ 'Dried', 'Other', 'Picked', 'Shaded', 'Soaked', 'Unshaded' };
for (Integer i = 0; i < lookups.size(); i++) {
    for (Integer j = i + 1; j < lookups.size(); j++) {
        Sb_Pick__c pick = new Sb_Pick__c();
        pick.putSObject(lookups[i] + '__r', new Sb_Nest__c(Code__c = lookups[i]));
        pick.putSObject(lookups[j] + '__r', new Sb_Nest__c(Code__c = lookups[j], Name = 'x'));
        System.debug(lookups[i] + ' or ' + lookups[j] + ': ' + (Database.insert(pick, false).getErrors()[0].getMessage().startsWith('More') ? lookups[j] : lookups[i]));
    }
}
Map<String, Sb_Keyed__c> none = new Map<String, Sb_Keyed__c>{
    'Ext__c' => new Sb_Keyed__c(Ext__c = '7'), 'Code__c' => new Sb_Keyed__c(Code__c = '7'), 'Num__c' => new Sb_Keyed__c(Num__c = 7), 'Name' => new Sb_Keyed__c(Name = '7'), 'Tight__c' => new Sb_Keyed__c(Tight__c = '7')
};
for (String need : none.keySet()) {
    for (String maybe : none.keySet()) {
        if (need == maybe) continue;
        String said = Database.insert(new Sb_Link__c(Need__r = none.get(need), Maybe__r = none.get(maybe)), false).getErrors()[0].getMessage();
        System.debug(need + ' or ' + maybe + ': ' + said.substringBetween('for field ', ' in'));
    }
}
insert new List<Sb_Keyed__c>{ new Sb_Keyed__c(Name = 'a', Num__c = 2) };
Map<String, Sb_Keyed__c> twice = new Map<String, Sb_Keyed__c>{ 'Code' => new Sb_Keyed__c(Code__c = 'twice'), 'Num' => new Sb_Keyed__c(Num__c = 2), 'Name' => new Sb_Keyed__c(Name = 'a') };
for (String need : twice.keySet()) {
    for (String maybe : twice.keySet()) {
        if (need != maybe) System.debug('two of ' + need + ' or ' + maybe + ': ' + Database.insert(new Sb_Link__c(Need__r = twice.get(need), Maybe__r = twice.get(maybe)), false).getErrors()[0].getMessage().substringBefore(':'));
    }
    for (String maybe : none.keySet()) System.debug('two of ' + need + ', none of ' + maybe + ': ' + Database.insert(new Sb_Link__c(Need__r = twice.get(need), Maybe__r = none.get(maybe)), false).getErrors()[0].getStatusCode());
}
List<String> reasons = new List<String>{ 'no field', 'two fields', 'null', 'no key', 'id beside' };
Sb_Keyed__c wrong(String reason) {
    if (reason == 'two fields') return new Sb_Keyed__c(Ext__c = 'A', Name = 'a');
    if (reason == 'null') return new Sb_Keyed__c(Ext__c = null);
    if (reason == 'no key') return new Sb_Keyed__c(Note__c = 'x');
    return reason == 'no field' ? new Sb_Keyed__c() : new Sb_Keyed__c(Ext__c = 'A');
}
for (String need : reasons) {
    for (String maybe : reasons) {
        if (need == maybe && need != 'id beside') continue;
        Sb_Link__c row = new Sb_Link__c(Need__r = wrong(need), Maybe__r = wrong(maybe));
        if (need == 'id beside') row.Need__c = a.Id;
        if (maybe == 'id beside') row.Maybe__c = a.Id;
        System.debug('need ' + need + ', maybe ' + maybe + ': ' + Database.insert(row, false).getErrors()[0].getMessage());
    }
}
String message(SObject row) {
    List<Database.Error> errors = Database.insert(row, false).getErrors();
    return errors.size() + ' ' + errors[0].getMessage().replaceAll('[a-zA-Z0-9]{18}', '<id>');
}
System.debug('two of two records: ' + message(new Sb_Link__c(Need__r = new Sb_Keyed__c(Code__c = 'twice'), Maybe__r = new Sb_Keyed__c(Name = 'a'))));
System.debug('two of two records, swapped: ' + message(new Sb_Link__c(Maybe__r = new Sb_Keyed__c(Code__c = 'twice'), Need__r = new Sb_Keyed__c(Name = 'a'))));
for (String one : new List<String>{ 'need', 'maybe', 'none', 'nil' }) {
    for (String other : new List<String>{ 'need', 'maybe', 'none', 'nil' }) {
        System.debug('ext ' + one + ', code ' + other + ': ' + message(new Sb_Link__c(Need__r = new Sb_Keyed__c(Ext__c = one), Maybe__r = new Sb_Keyed__c(Code__c = other))));
        System.debug('code ' + one + ', ext ' + other + ': ' + message(new Sb_Link__c(Need__r = new Sb_Keyed__c(Code__c = one), Maybe__r = new Sb_Keyed__c(Ext__c = other))));
    }
}
System.debug('contact and user: ' + message(new Contact(LastName = 'x', ReportsTo = new Contact(Email = 'none@example.com'), Owner = new User(Username = 'nobody@nowhere.sb'))));
System.debug('contact and user: ' + message(new Contact(LastName = 'x', ReportsTo = new Contact(Email = 'nil@example.com'), Owner = new User(Username = 'somebody@nowhere.sb'))));
System.debug('two keys of one hash bucket: ' + message(new Sb_Link__c(Maybe__r = new Sb_Keyed__c(Ext__c = 'maybe'), Need__r = new Sb_Keyed__c(Ext__c = 'need'))));
System.debug('two keys of one hash bucket, swapped: ' + message(new Sb_Link__c(Maybe__r = new Sb_Keyed__c(Ext__c = 'need'), Need__r = new Sb_Keyed__c(Ext__c = 'maybe'))));
