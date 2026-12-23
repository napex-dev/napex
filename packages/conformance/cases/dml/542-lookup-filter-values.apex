// Lookup filters that compare with a value: contains, notContain and notEqual of a list of values, the record type by name, a field through a
// relationship, a checkbox of the saving record, the running user's UserType, and fields of a picked User. Which rows save.
Sb_Nest__c peerLower = new Sb_Nest__c(Name = 'sift', Code__c = 'ab');
Sb_Nest__c peerUpper = new Sb_Nest__c(Name = 'sift', Code__c = 'AB');
insert new List<Sb_Nest__c>{ peerLower, peerUpper };

List<String> codes = new List<String>{ 'ab', 'AB', 'xaby', 'cd', 'ab,cd', 'zz', null };
List<Sb_Nest__c> coded = new List<Sb_Nest__c>();
for (String code : codes) coded.add(new Sb_Nest__c(Name = 'sift', Code__c = code));
insert coded;
List<String> names = new List<String>();
List<Sb_Sift3__c> rows = new List<Sb_Sift3__c>();
for (Integer i = 0; i < codes.size(); i++) {
    rows.add(new Sb_Sift3__c(Name = 'r', Words__c = coded[i].Id));
    names.add('contains ' + codes[i]);
    rows.add(new Sb_Sift3__c(Name = 'r', Lacks__c = coded[i].Id));
    names.add('notContain ' + codes[i]);
    rows.add(new Sb_Sift3__c(Name = 'r', Unlike__c = coded[i].Id));
    names.add('notEqual ' + codes[i]);
}

Id gold = [SELECT Id FROM RecordType WHERE SObjectType = 'Sb_Nest__c' AND DeveloperName = 'Sb_Gold'].Id;
Id tin = [SELECT Id FROM RecordType WHERE SObjectType = 'Sb_Nest__c' AND DeveloperName = 'Sb_Tin'].Id;
Sb_Nest__c golden = new Sb_Nest__c(Name = 'sift', RecordTypeId = gold);
Sb_Nest__c tinny = new Sb_Nest__c(Name = 'sift', RecordTypeId = tin);
insert new List<Sb_Nest__c>{ golden, tinny };
rows.add(new Sb_Sift3__c(Name = 'r', Typed__c = golden.Id));
names.add('record type name, gold');
rows.add(new Sb_Sift3__c(Name = 'r', Typed__c = tinny.Id));
names.add('record type name, tin');
rows.add(new Sb_Sift3__c(Name = 'r', Typedid__c = golden.Id));
names.add('record type id by name, gold');
rows.add(new Sb_Sift3__c(Name = 'r', Typedid__c = tinny.Id));
names.add('record type id by name, tin');

List<Database.SaveResult> results = Database.insert(rows, false);
for (Integer i = 0; i < results.size(); i++) {
    Database.SaveResult r = results[i];
    System.debug(names[i] + ' : ' + (r.isSuccess() ? 'saved' : r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getFields()));
}

Sb_Nest__c underLower = new Sb_Nest__c(Name = 'sift', Peer__c = peerLower.Id);
Sb_Nest__c underUpper = new Sb_Nest__c(Name = 'sift', Peer__c = peerUpper.Id);
insert new List<Sb_Nest__c>{ underLower, underUpper };
Id me = UserInfo.getUserId();
List<Sb_Sift4__c> users = new List<Sb_Sift4__c>{
    new Sb_Sift4__c(Name = 'usertype standard', Usual__c = peerLower.Id),
    new Sb_Sift4__c(Name = 'usertype guest', Guest__c = peerLower.Id),
    new Sb_Sift4__c(Name = 'company of user', Firm__c = me),
    new Sb_Sift4__c(Name = 'peer code ab', Above__c = underLower.Id),
    new Sb_Sift4__c(Name = 'peer code AB', Above__c = underUpper.Id),
    new Sb_Sift4__c(Name = 'no peer', Above__c = peerLower.Id)
};
results = Database.insert(users, false);
for (Integer i = 0; i < results.size(); i++) {
    Database.SaveResult r = results[i];
    System.debug(users[i].Name + ' : ' + (r.isSuccess() ? 'saved' : r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getFields()));
}

List<Sb_Sift2__c> flagged = new List<Sb_Sift2__c>{
    new Sb_Sift2__c(Name = 'flag and ab', Flagged__c = peerLower.Id, Flag__c = true),
    new Sb_Sift2__c(Name = 'flag and AB', Flagged__c = peerUpper.Id, Flag__c = true),
    new Sb_Sift2__c(Name = 'no flag and ab', Flagged__c = peerLower.Id),
    new Sb_Sift2__c(Name = 'profile contains ADMIN', Boss__c = me)
};
results = Database.insert(flagged, false);
for (Integer i = 0; i < results.size(); i++) {
    Database.SaveResult r = results[i];
    System.debug(flagged[i].Name + ' : ' + (r.isSuccess() ? 'saved' : r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getFields()));
}
