// Validation rules on upsert, with $User, and reading a parent's record type.
List<String> out = new List<String>();
Sb_Rule__c closed = new Sb_Rule__c(Name = 'c', Req__c = 'x', ReqPick__c = 'One', Status__c = '3. Closed', Kind__c = 'Fixed', Rate__c = 1);
insert closed;
closed.Status__c = 'Active';
List<Database.UpsertResult> rs = Database.upsert(new List<Sb_Rule__c>{
    closed,
    new Sb_Rule__c(Name = 'n1', Req__c = 'x', ReqPick__c = 'One', Status__c = 'Active', Kind__c = 'Fixed'),
    new Sb_Rule__c(Name = 'n2', Req__c = 'x', ReqPick__c = 'One', Status__c = 'Active', Kind__c = 'Fixed', Rate__c = 2)
}, false);
for (Database.UpsertResult u : rs) out.add('1 upsert ' + u.isSuccess() + ' created ' + u.isCreated() + ' ' + (u.isSuccess() ? '' : u.getErrors()[0].getMessage()));

String alias = [SELECT Alias FROM User WHERE Id = :UserInfo.getUserId()].Alias;
out.add('2 own alias ok ' + Database.insert(new Sb_Rule__c(Name = 'user:' + alias, Req__c = 'x', ReqPick__c = 'One', Status__c = 'Draft'), false).isSuccess());
Database.SaveResult nobody = Database.insert(new Sb_Rule__c(Name = 'user:nobody', Req__c = 'x', ReqPick__c = 'One', Status__c = 'Draft'), false);
out.add('3 another alias ' + nobody.isSuccess() + ' ' + (nobody.isSuccess() ? '' : nobody.getErrors()[0].getStatusCode() + ' | ' + nobody.getErrors()[0].getMessage() + ' | ' + nobody.getErrors()[0].getFields()));

Id alphaType = [SELECT Id FROM RecordType WHERE SObjectType = 'Sb_Parent__c' AND DeveloperName = 'Sb_Alpha'].Id;
Sb_Parent__c alpha = new Sb_Parent__c(Name = 'A', RecordTypeId = alphaType);
insert alpha;
Database.SaveResult typed = Database.insert(new Sb_Rule__c(Name = 'rt:1', Req__c = 'x', ReqPick__c = 'One', Status__c = 'Draft', Parent__c = alpha.Id), false);
out.add('4 parent of the record type ' + typed.isSuccess() + ' ' + (typed.isSuccess() ? '' : typed.getErrors()[0].getMessage() + ' ' + typed.getErrors()[0].getFields()));
// A parent saved without a record type is left out: the org gives it the only record type the permission set grants, which the mirror cannot tell.
out.add('5 no parent ok '+ Database.insert(new Sb_Rule__c(Name = 'rt:3', Req__c = 'x', ReqPick__c = 'One', Status__c = 'Draft'), false).isSuccess());
Sb_Rule__c moved = new Sb_Rule__c(Name = 'rt:4', Req__c = 'x', ReqPick__c = 'One', Status__c = 'Draft');
insert moved;
moved.Parent__c = alpha.Id;
out.add('6 update to such a parent ' + Database.update(moved, false).isSuccess());
for (String s : out) System.debug(s);
