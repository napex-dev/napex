// Whether an undelete runs the validation rules of the record that comes back: its parent was locked while it was in the recycle bin.
Sb_Parent__c p = new Sb_Parent__c(Name = 'P', Tier__c = 'open');
insert p;
Sb_Rule__c r = new Sb_Rule__c(Name = 'r', Req__c = 'x', ReqPick__c = 'One', Status__c = 'Draft', Parent__c = p.Id);
insert r;
delete r;
p.Tier__c = 'locked now';
update p;
Database.SaveResult edited = Database.insert(new Sb_Rule__c(Name = 'r2', Req__c = 'x', ReqPick__c = 'One', Status__c = 'Draft', Parent__c = p.Id), false);
System.debug('1 insert under the locked parent ' + edited.isSuccess() + ' ' + (edited.isSuccess() ? '' : edited.getErrors()[0].getMessage()));
Database.UndeleteResult back = Database.undelete(r, false);
System.debug('2 undelete under the locked parent ' + back.isSuccess() + ' ' + (back.isSuccess() ? '' : back.getErrors()[0].getStatusCode() + ' | ' + back.getErrors()[0].getMessage() + ' | ' + back.getErrors()[0].getFields()));
System.debug('2 rules stored ' + [SELECT COUNT() FROM Sb_Rule__c WHERE Parent__c = :p.Id]);
