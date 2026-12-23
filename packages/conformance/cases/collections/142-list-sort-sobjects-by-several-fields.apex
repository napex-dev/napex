// List.sort() of SObjects that hold several fields: which field decides, standard before custom, null and unset, and the order of each field type.
// Each row carries its label in a custom field that sorts after every other field the list uses.
void show(String title, List<SObject> rows, String key) {
    rows.sort();
    List<String> out = new List<String>();
    for (SObject r : rows) out.add(String.valueOf(r.get(key)));
    System.debug(title + ' ' + String.join(out, ' '));
}
// Standard fields in alphabetical order, whatever order they were set in.
show('std', new List<SObject>{
    new Account(Sb_Num__c = 1, Site = 'a', Industry = 'b'),
    new Account(Sb_Num__c = 2, Site = 'b', Industry = 'a'),
    new Account(Sb_Num__c = 3, Site = 'a', Industry = 'a')
}, 'Sb_Num__c');
// Name first, then standard, then custom.
show('name then std then custom', new List<SObject>{
    new Account(Sb_Num__c = 1, Name = 'n', Site = 'b', Sb_Dst__c = 'a'),
    new Account(Sb_Num__c = 2, Name = 'n', Site = 'a', Sb_Dst__c = 'b'),
    new Account(Sb_Num__c = 3, Name = 'm', Site = 'z', Sb_Dst__c = 'z'),
    new Account(Sb_Num__c = 4, Name = 'n', Site = 'a', Sb_Dst__c = 'a')
}, 'Sb_Num__c');
// A standard field late in the alphabet against a custom field early in it.
show('website before custom', new List<SObject>{
    new Account(Sb_Num__c = 1, Website = 'b', Sb_Dst__c = 'a'),
    new Account(Sb_Num__c = 2, Website = 'a', Sb_Dst__c = 'b')
}, 'Sb_Num__c');
// An unset field and a field set to null, against a value.
show('unset', new List<SObject>{
    new Account(Sb_Num__c = 1, Industry = 'a', Site = 'b'),
    new Account(Sb_Num__c = 2, Site = 'a'),
    new Account(Sb_Num__c = 3, Industry = null, Site = 'c'),
    new Account(Sb_Num__c = 4, Industry = 'a')
}, 'Sb_Num__c');
// Custom fields in alphabetical order: Active__c, Opened__c, Score__c, State__c.
show('custom', new List<SObject>{
    new Sb_Parent__c(Tier__c = '1', Active__c = true, Score__c = 1),
    new Sb_Parent__c(Tier__c = '2', Active__c = false, Score__c = 2),
    new Sb_Parent__c(Tier__c = '3', Active__c = false, Score__c = 1)
}, 'Tier__c');
show('number', new List<SObject>{
    new Sb_Parent__c(Tier__c = '1', Score__c = 10),
    new Sb_Parent__c(Tier__c = '2', Score__c = 9.5),
    new Sb_Parent__c(Tier__c = '3', Score__c = -1),
    new Sb_Parent__c(Tier__c = '4')
}, 'Tier__c');
show('date', new List<SObject>{
    new Sb_Parent__c(Tier__c = '1', Opened__c = Date.newInstance(2031, 1, 2)),
    new Sb_Parent__c(Tier__c = '2', Opened__c = Date.newInstance(2030, 1, 2)),
    new Sb_Parent__c(Tier__c = '3')
}, 'Tier__c');
show('datetime', new List<SObject>{
    new Sb_Child__c(Kind__c = '1', At__c = Datetime.newInstanceGmt(2031, 1, 2, 3, 0, 0)),
    new Sb_Child__c(Kind__c = '2', At__c = Datetime.newInstanceGmt(2031, 1, 2, 2, 0, 0))
}, 'Kind__c');
show('strings', new List<SObject>{
    new Account(Sb_Num__c = 1, Site = 'b'), new Account(Sb_Num__c = 2, Site = 'B'), new Account(Sb_Num__c = 3, Site = 'a'),
    new Account(Sb_Num__c = 4, Site = ''), new Account(Sb_Num__c = 5, Site = 'A'), new Account(Sb_Num__c = 6),
    new Account(Sb_Num__c = 7, Site = '10'), new Account(Sb_Num__c = 8, Site = '9')
}, 'Sb_Num__c');
// Name compared as text.
show('name case', new List<SObject>{ new Account(Name = 'b'), new Account(Name = 'B'), new Account(Name = 'a'), new Account(Name = 'A') }, 'Name');
// A picklist whose values are listed as 'Go' then '3. Done'.
show('picklist', new List<SObject>{
    new Sb_Changed__c(Name = 'n', Watch__c = '1', Pick__c = '3. Done'),
    new Sb_Changed__c(Name = 'n', Watch__c = '2', Pick__c = 'Go'),
    new Sb_Changed__c(Name = 'n', Watch__c = '3', Pick__c = 'Alpha')
}, 'Watch__c');
// Lookups and the Id.
insert new List<Account>{ new Account(Name = 'Sb_srt 1'), new Account(Name = 'Sb_srt 2') };
List<Account> found = [SELECT Id, Name FROM Account WHERE Name LIKE 'Sb_srt%' ORDER BY Id];
show('lookup', new List<SObject>{
    new Contact(Title = '1', AccountId = found[1].Id, Department = 'a'),
    new Contact(Title = '2', AccountId = found[0].Id, Department = 'b')
}, 'Title');
show('lookup after Department', new List<SObject>{
    new Contact(Title = '1', OwnerId = UserInfo.getUserId(), Department = 'b'),
    new Contact(Title = '2', Department = 'a')
}, 'Title');
show('id only', new List<SObject>{
    new Account(Id = found[1].Id, Sb_Num__c = 1, Site = 'b'),
    new Account(Id = found[0].Id, Sb_Num__c = 2, Site = 'a')
}, 'Sb_Num__c');
List<SObject> idOnly = new List<SObject>{ new Account(Id = found[1].Id, Sb_Num__c = 1), new Account(Id = found[0].Id, Sb_Num__c = 1) };
idOnly.sort();
System.debug('id differs, order kept ' + (idOnly[0].Id == found[1].Id));
// Queried rows.
insert new List<Sb_Parent__c>{
    new Sb_Parent__c(Name = 'Sb_srt', Tier__c = 'q1', Score__c = 2, Active__c = true),
    new Sb_Parent__c(Name = 'Sb_srt', Tier__c = 'q2', Score__c = 1, Active__c = true),
    new Sb_Parent__c(Name = 'Sb_srt', Tier__c = 'q3', Score__c = 3, Active__c = false)
};
show('queried', [SELECT Tier__c, Score__c, Active__c, Name FROM Sb_Parent__c WHERE Name = 'Sb_srt'], 'Tier__c');
