List<String> out = new List<String>();
Database.SaveResult r = Database.insert(new Sb_Rule__c(Name = 'r', Status__c = 'Draft'), false);
for (Database.Error e : r.getErrors()) out.add('1 both missing ' + e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
Database.SaveResult r2 = Database.insert(new Sb_Rule__c(Name = 'r', Status__c = 'Draft', ReqPick__c = 'One'), false);
for (Database.Error e : r2.getErrors()) out.add('2 text missing ' + e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
Database.SaveResult r3 = Database.insert(new Sb_Rule__c(Name = 'r', Status__c = 'Draft', ReqPick__c = 'One', Req__c = ''), false);
out.add('3 empty string ' + r3.isSuccess() + ' ' + (r3.isSuccess() ? '' : r3.getErrors()[0].getMessage()));
try { insert new Sb_Rule__c(Name = 'r', Req__c = 'x'); out.add('4 ok'); }
catch (DmlException ex) { out.add('4 ' + ex.getDmlType(0) + ' | ' + ex.getDmlFieldNames(0) + ' | ' + ex.getMessage()); }
Sb_Rule__c ok = new Sb_Rule__c(Name = 'ok', Req__c = 'x', ReqPick__c = 'Two', Status__c = 'Draft');
insert ok;
ok.Req__c = null;
Database.SaveResult u = Database.update(ok, false);
out.add('5 update to null ' + u.isSuccess() + ' ' + (u.isSuccess() ? '' : u.getErrors()[0].getStatusCode() + ' ' + u.getErrors()[0].getMessage() + ' ' + u.getErrors()[0].getFields()));
Sb_Rule__c partial = new Sb_Rule__c(Id = ok.Id, Name = 'renamed');
out.add('6 update without the field ok ' + Database.update(partial, false).isSuccess());
Database.SaveResult vr = Database.insert(new Sb_Rule__c(Name = 'v', Status__c = 'Active', Kind__c = 'Fixed'), false);
List<String> both = new List<String>();
for (Database.Error e : vr.getErrors()) both.add(e.getStatusCode() + ' ' + e.getMessage());
out.add('7 required and rule together ' + both);
Schema.DescribeFieldResult f = Sb_Rule__c.Req__c.getDescribe();
out.add('8 describe nillable ' + f.isNillable() + ' defaulted ' + f.isDefaultedOnCreate());
for (String s : out) System.debug(s);
