List<String> out = new List<String>();
delete [SELECT Id FROM Sb_Hier__c WHERE SetupOwnerId = :UserInfo.getOrganizationId()];

Sb_Rule__c a = new Sb_Rule__c(Name = 'a', Req__c = 'x', ReqPick__c = 'One', Status__c = 'Active', Kind__c = 'Fixed');
Database.SaveResult r = Database.insert(a, false);
out.add('1 needs rate ok ' + r.isSuccess());
for (Database.Error e : r.getErrors()) out.add('1 ' + e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
a.Rate__c = 0;
out.add('2 zero is not blank ok ' + Database.insert(a, false).isSuccess());

Sb_Rule__c d = new Sb_Rule__c(Name = 'd', Req__c = 'x', ReqPick__c = 'One', Status__c = 'Draft', Kind__c = 'Fixed');
out.add('3 draft ok ' + Database.insert(d, false).isSuccess());
d.Status__c = '3. Closed';
Database.SaveResult u = Database.update(d, false);
out.add('4 close without rate ' + u.isSuccess() + ' ' + (u.getErrors().isEmpty() ? '' : u.getErrors()[0].getMessage()));
d.Rate__c = 1;
update d;
d.Status__c = 'Active';
Database.SaveResult reopen = Database.update(d, false);
out.add('5 reopen ' + reopen.isSuccess() + ' ' + (reopen.getErrors().isEmpty() ? '' : reopen.getErrors()[0].getStatusCode() + ' ' + reopen.getErrors()[0].getMessage() + ' ' + reopen.getErrors()[0].getFields()));
out.add('5 in memory after refusal ' + d.Status__c + ' stored ' + [SELECT Status__c FROM Sb_Rule__c WHERE Id = :d.Id].Status__c);

List<Database.SaveResult> batchRows = Database.insert(new List<Sb_Rule__c>{
    new Sb_Rule__c(Name = 'b1', Req__c = 'x', ReqPick__c = 'One', Status__c = 'Active', Kind__c = 'Fixed', Rate__c = 1),
    new Sb_Rule__c(Name = 'b2', Req__c = 'x', ReqPick__c = 'One', Status__c = 'Active', Kind__c = 'Fixed'),
    new Sb_Rule__c(Name = 'b3', Req__c = 'x', ReqPick__c = 'One', Status__c = 'Draft')
}, false);
for (Database.SaveResult s : batchRows) out.add('6 bulk ' + s.isSuccess() + ' ' + (s.isSuccess() ? '' : s.getErrors()[0].getMessage()));

try { insert new Sb_Rule__c(Name = 'b4', Req__c = 'x', ReqPick__c = 'One', Status__c = 'Active', Kind__c = 'Fixed'); out.add('7 ok'); }
catch (DmlException ex) { out.add('7 ' + ex.getDmlType(0) + ' | ' + ex.getDmlFieldNames(0) + ' | ' + ex.getDmlMessage(0) + ' | ' + ex.getMessage()); }

Sb_Rule__c g = new Sb_Rule__c(Name = 'g', Req__c = 'x', ReqPick__c = 'One', Status__c = '3. Closed');
out.add('8 guard off ok ' + Database.insert(g, false).isSuccess());
insert new Sb_Hier__c(SetupOwnerId = UserInfo.getOrganizationId(), Guard__c = true);
Sb_Rule__c g2 = new Sb_Rule__c(Name = 'g2', Req__c = 'x', ReqPick__c = 'One', Status__c = '3. Closed');
Database.SaveResult gr = Database.insert(g2, false);
out.add('9 guard on ' + gr.isSuccess() + ' ' + (gr.isSuccess() ? '' : gr.getErrors()[0].getMessage() + ' ' + gr.getErrors()[0].getFields()));

Sb_Parent__c locked = new Sb_Parent__c(Name = 'L', Tier__c = 'locked-1');
Sb_Parent__c open = new Sb_Parent__c(Name = 'O', Tier__c = 'open');
insert new List<Sb_Parent__c>{ locked, open };
Database.SaveResult lr = Database.insert(new Sb_Rule__c(Name = 'l', Req__c = 'x', ReqPick__c = 'One', Status__c = 'Draft', Parent__c = locked.Id), false);
out.add('10 cross-object ' + lr.isSuccess() + ' ' + (lr.isSuccess() ? '' : lr.getErrors()[0].getMessage() + ' ' + lr.getErrors()[0].getFields()));
out.add('11 open parent ok ' + Database.insert(new Sb_Rule__c(Name = 'o', Req__c = 'x', ReqPick__c = 'One', Status__c = 'Draft', Parent__c = open.Id), false).isSuccess());

Database.SaveResult two = Database.insert(new Sb_Rule__c(Name = 't', Req__c = 'x', ReqPick__c = 'One', Status__c = 'Active', Kind__c = 'Fixed', Parent__c = locked.Id), false);
List<String> msgs = new List<String>();
for (Database.Error e : two.getErrors()) msgs.add(e.getMessage() + ' ' + e.getFields());
out.add('12 two rules ' + msgs);

delete [SELECT Id FROM Sb_Hier__c WHERE SetupOwnerId = :UserInfo.getOrganizationId()];
for (String s : out) System.debug(s);
