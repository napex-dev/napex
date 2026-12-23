// When a lookup filter is checked and where its refusal comes: an update that touches neither the lookup nor the filter's fields, a save in system
// mode, an undelete, several failed lookups on one row, a validation rule on the same row, and triggers that mend, break or refuse the row
// (classes/Dml_SiftTrg). The filter of Tied__c: the picked row's Peer__c is the saving row's Other__c.
Sb_Nest__c a = new Sb_Nest__c(Name = 'sift');
insert a;
Sb_Nest__c b = new Sb_Nest__c(Name = 'sift', Peer__c = a.Id);
insert b;
Sb_Nest__c other = new Sb_Nest__c(Name = 'sift');
insert other;

String say(Database.SaveResult r) {
    if (r.isSuccess()) return 'saved';
    List<String> out = new List<String>();
    for (Database.Error e : r.getErrors()) out.add(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
    return String.join(out, ' ;; ');
}

Sb_Sift__c row = new Sb_Sift__c(Name = 'sift', Tied__c = b.Id, Other__c = a.Id);
insert row;
b.Peer__c = other.Id;
update b;
System.debug('rename only : ' + say(Database.update(new Sb_Sift__c(Id = row.Id, Name = 'renamed'), false)));
System.debug('no field at all : ' + say(Database.update(new Sb_Sift__c(Id = row.Id), false)));
System.debug('system mode : ' + Dml_SiftSystem.rename(row.Id));
System.debug('user mode : ' + say(Database.update(new Sb_Sift__c(Id = row.Id, Name = 'usr'), false, AccessLevel.USER_MODE)));
System.debug('lookup emptied : ' + say(Database.update(new Sb_Sift__c(Id = row.Id, Tied__c = null), false)));
System.debug('set again : ' + say(Database.update(new Sb_Sift__c(Id = row.Id, Tied__c = b.Id), false)));
System.debug('set again with its source : ' + say(Database.update(new Sb_Sift__c(Id = row.Id, Tied__c = b.Id, Other__c = other.Id), false)));
System.debug('source changed away : ' + say(Database.update(new Sb_Sift__c(Id = row.Id, Other__c = a.Id), false)));

b.Peer__c = a.Id;
update b;
delete row;
try {
    undelete row;
    System.debug('undelete : saved');
} catch (DmlException e) {
    System.debug('undelete : ' + e.getDmlStatusCode(0));
}

Sb_Nest__c off = new Sb_Nest__c(Name = 'sift', Code__c = 'off');
insert off;
System.debug('rule alone : ' + say(Database.insert(new Sb_Pick__c(Name = 'sift', Note__c = 'rule'), false)));
System.debug('rule and filter : ' + say(Database.insert(new Sb_Pick__c(Name = 'sift', Picked__c = off.Id, Note__c = 'rule'), false)));
System.debug('two filters : ' + say(Database.insert(new Sb_Sift__c(Name = 'sift', Tied__c = b.Id, Rev__c = b.Id), false)));
Sb_Nest__c cd = new Sb_Nest__c(Name = 'sift', Code__c = 'cd');
insert cd;
System.debug('three filters : ' + say(Database.insert(new Sb_Sift3__c(Name = 'sift', Words__c = off.Id, Unlike__c = cd.Id, Lacks__c = cd.Id), false)));
System.debug('before trigger mends : ' + say(Database.insert(new Sb_Sift__c(Name = 'sift-trg', Tied__c = b.Id, Also__c = a.Id, Note__c = 'fix'), false)));
System.debug('before trigger breaks : ' + say(Database.insert(new Sb_Sift__c(Name = 'sift-trg', Tied__c = b.Id, Other__c = a.Id, Note__c = 'break'), false)));
System.debug('trigger refuses : ' + say(Database.insert(new Sb_Sift__c(Name = 'sift-trg', Tied__c = b.Id, Note__c = 'error'), false)));
System.debug('plain refusal under a trigger : ' + say(Database.insert(new Sb_Sift__c(Name = 'sift-trg', Tied__c = b.Id), false)));
