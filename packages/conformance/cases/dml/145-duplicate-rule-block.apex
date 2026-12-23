List<String> out = new List<String>();
Sb_Dupe__c first = new Sb_Dupe__c(Name = 'first', Code__c = 'C-1');
insert first;
Database.SaveResult r = Database.insert(new Sb_Dupe__c(Name = 'second', Code__c = 'C-1'), false);
out.add('1 ok ' + r.isSuccess());
for (Database.Error e : r.getErrors()) {
    out.add('1 ' + e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields() + ' | duplicateError ' + (e instanceof Database.DuplicateError));
    if (e instanceof Database.DuplicateError) {
        Datacloud.DuplicateResult dr = ((Database.DuplicateError) e).getDuplicateResult();
        out.add('1 rule ' + dr.getDuplicateRule() + ' entity ' + dr.getDuplicateRuleEntityType() + ' allowSave ' + dr.isAllowSave() + ' message ' + dr.getErrorMessage());
        for (Datacloud.MatchResult mr : dr.getMatchResults()) {
            out.add('1 match ' + mr.getRule() + ' size ' + mr.getSize() + ' first is match ' + (mr.getMatchRecords()[0].getRecord().Id == first.Id));
        }
    }
}
try { insert new Sb_Dupe__c(Name = 'third', Code__c = 'C-1'); out.add('2 ok'); }
catch (DmlException ex) { out.add('2 ' + ex.getDmlType(0) + ' | ' + ex.getDmlMessage(0) + ' | ' + ex.getMessage()); }
out.add('3 case differs ok ' + Database.insert(new Sb_Dupe__c(Name = 'case', Code__c = 'c-1'), false).isSuccess());
out.add('4 blank ok ' + Database.insert(new Sb_Dupe__c(Name = 'blank1'), false).isSuccess() + ' ' + Database.insert(new Sb_Dupe__c(Name = 'blank2'), false).isSuccess());
Database.DMLOptions o = new Database.DMLOptions();
o.DuplicateRuleHeader.allowSave = true;
out.add('5 allowSave ok ' + Database.insert(new Sb_Dupe__c(Name = 'allowed', Code__c = 'C-1'), o).isSuccess());
List<Database.SaveResult> batch = Database.insert(new List<Sb_Dupe__c>{ new Sb_Dupe__c(Name = 'n1', Code__c = 'N'), new Sb_Dupe__c(Name = 'n2', Code__c = 'N') }, false);
for (Database.SaveResult s : batch) out.add('6 same batch ' + s.isSuccess() + ' ' + (s.isSuccess() ? '' : String.valueOf(s.getErrors()[0].getStatusCode())));
Sb_Dupe__c other = new Sb_Dupe__c(Name = 'other', Code__c = 'C-2');
insert other;
other.Code__c = 'C-1';
Database.SaveResult u = Database.update(other, false);
out.add('7 update into duplicate ' + u.isSuccess() + ' ' + (u.isSuccess() ? '' : u.getErrors()[0].getStatusCode() + ' ' + u.getErrors()[0].getMessage()));
for (String s : out) System.debug(s);
