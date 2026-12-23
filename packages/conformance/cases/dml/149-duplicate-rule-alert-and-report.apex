// Duplicate rules that allow the save: one that alerts and one that only reports, with and without DuplicateRuleHeader.allowSave.
// And a blocking rule on an update that leaves the matched field alone.
List<String> out = new List<String>();
Sb_Alert__c first = new Sb_Alert__c(Name = 'a1', Code__c = 'A-1');
insert first;
Database.SaveResult r = Database.insert(new Sb_Alert__c(Name = 'a2', Code__c = 'A-1'), false);
out.add('1 alert rule ok ' + r.isSuccess() + ' errors ' + r.getErrors().size());
for (Database.Error e : r.getErrors()) {
    out.add('1 ' + e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields() + ' | duplicateError ' + (e instanceof Database.DuplicateError));
    if (e instanceof Database.DuplicateError) {
        Datacloud.DuplicateResult dr = ((Database.DuplicateError) e).getDuplicateResult();
        out.add('1 rule ' + dr.getDuplicateRule() + ' allowSave ' + dr.isAllowSave() + ' message ' + dr.getErrorMessage() + ' matches ' + dr.getMatchResults()[0].getSize());
    }
}
try { insert new Sb_Alert__c(Name = 'a3', Code__c = 'A-1'); out.add('2 insert ok'); }
catch (DmlException ex) { out.add('2 ' + ex.getDmlType(0) + ' | ' + ex.getMessage()); }

Database.DMLOptions allow = new Database.DMLOptions();
allow.DuplicateRuleHeader.allowSave = true;
Database.SaveResult allowed = Database.insert(new Sb_Alert__c(Name = 'a4', Code__c = 'A-1'), allow);
out.add('3 allowSave true ok ' + allowed.isSuccess() + ' errors ' + allowed.getErrors().size() + (allowed.getErrors().isEmpty() ? '' : ' ' + allowed.getErrors()[0].getStatusCode() + ' duplicateError ' + (allowed.getErrors()[0] instanceof Database.DuplicateError)));
Database.DMLOptions refuse = new Database.DMLOptions();
refuse.DuplicateRuleHeader.allowSave = false;
Database.SaveResult refused = Database.insert(new Sb_Alert__c(Name = 'a5', Code__c = 'A-1'), refuse);
out.add('4 allowSave false ok ' + refused.isSuccess() + (refused.getErrors().isEmpty() ? '' : ' ' + refused.getErrors()[0].getStatusCode()));
Database.DMLOptions plain = new Database.DMLOptions();
Database.SaveResult unset = Database.insert(new Sb_Alert__c(Name = 'a6', Code__c = 'A-1'), plain);
out.add('5 options without allowSave ok ' + unset.isSuccess() + (unset.getErrors().isEmpty() ? '' : ' ' + unset.getErrors()[0].getStatusCode()));

Sb_Alert__c other = new Sb_Alert__c(Name = 'o', Code__c = 'A-2');
insert other;
other.Code__c = 'A-1';
Database.SaveResult u = Database.update(other, false);
out.add('6 update into a duplicate ' + u.isSuccess() + (u.getErrors().isEmpty() ? '' : ' ' + u.getErrors()[0].getStatusCode() + ' ' + u.getErrors()[0].getMessage()));
out.add('7 update with allowSave ' + Database.update(other, allow).isSuccess());
out.add('8 alerts stored with the code ' + [SELECT COUNT() FROM Sb_Alert__c WHERE Code__c = 'A-1']);

insert new Sb_Quiet__c(Name = 'q1', Code__c = 'Q-1');
Database.SaveResult quiet = Database.insert(new Sb_Quiet__c(Name = 'q2', Code__c = 'Q-1'), false);
out.add('9 report rule ok ' + quiet.isSuccess() + ' errors ' + quiet.getErrors().size());
try { insert new Sb_Quiet__c(Name = 'q3', Code__c = 'Q-1'); out.add('10 insert ok'); }
catch (DmlException ex) { out.add('10 ' + ex.getDmlType(0) + ' | ' + ex.getMessage()); }
out.add('11 allowSave false ok ' + Database.insert(new Sb_Quiet__c(Name = 'q4', Code__c = 'Q-1'), refuse).isSuccess());

Sb_Dupe__c n1 = new Sb_Dupe__c(Name = 'n1', Code__c = 'N');
Sb_Dupe__c n2 = new Sb_Dupe__c(Name = 'n2', Code__c = 'N');
insert new List<Sb_Dupe__c>{ n1, n2 };
n1.Name = 'renamed';
Database.SaveResult rename = Database.update(n1, false);
out.add('12 blocking rule, update that carries the same code ' + rename.isSuccess() + (rename.getErrors().isEmpty() ? '' : ' ' + rename.getErrors()[0].getStatusCode()));
Database.SaveResult nameOnly = Database.update(new Sb_Dupe__c(Id = n2.Id, Name = 'name only'), false);
out.add('13 blocking rule, update without the code ' + nameOnly.isSuccess() + (nameOnly.getErrors().isEmpty() ? '' : ' ' + nameOnly.getErrors()[0].getStatusCode()));
n1.Code__c = 'n';
Database.SaveResult recase = Database.update(n1, false);
out.add('14 blocking rule, code in another case ' + recase.isSuccess() + (recase.getErrors().isEmpty() ? '' : ' ' + recase.getErrors()[0].getStatusCode()));
Sb_Dupe__c spaced = new Sb_Dupe__c(Name = 'spaced', Code__c = ' N ');
Database.SaveResult space = Database.insert(spaced, false);
out.add('15 blocking rule, code with spaces around ' + space.isSuccess() + ' stored as [' + (space.isSuccess() ? [SELECT Code__c FROM Sb_Dupe__c WHERE Id = :spaced.Id].Code__c : '') + ']');
for (String s : out) System.debug(s);
