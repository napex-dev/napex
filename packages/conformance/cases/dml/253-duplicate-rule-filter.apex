// Duplicate rules with conditions on which records they check (duplicateRuleFilter). Sb_Filt_Block checks a record whose Name is not 'skip' and not blank
// (items ANDed); Sb_FiltEq_Block checks a record whose Name equals 'check'. Does a condition limit the saved record, the stored records, or both?
List<String> out = new List<String>();
String ok = 'ok ';

insert new Sb_Filt__c(Name = 'a', Code__c = 'X');
Database.SaveResult r1 = Database.insert(new Sb_Filt__c(Name = 'b', Code__c = 'X'), false);
out.add('1 notEqual, saved record meets it ' + r1.isSuccess() + (r1.getErrors().isEmpty() ? '' : ' ' + r1.getErrors()[0].getStatusCode() + ' ' + r1.getErrors()[0].getMessage()));
Database.SaveResult r2 = Database.insert(new Sb_Filt__c(Name = 'skip', Code__c = 'X'), false);
out.add('2 notEqual, saved record fails it ' + r2.isSuccess() + (r2.getErrors().isEmpty() ? '' : ' ' + r2.getErrors()[0].getStatusCode()));
Database.SaveResult r3 = Database.insert(new Sb_Filt__c(Name = 'SKIP', Code__c = 'X'), false);
out.add('3 notEqual, saved record fails it in another case ' + r3.isSuccess() + (r3.getErrors().isEmpty() ? '' : ' ' + r3.getErrors()[0].getStatusCode()));

// A stored record that fails the conditions: does it count as a duplicate?
insert new Sb_Filt__c(Name = 'skip', Code__c = 'Y');
Database.SaveResult r4 = Database.insert(new Sb_Filt__c(Name = 'c', Code__c = 'Y'), false);
out.add('4 stored record fails the conditions ' + r4.isSuccess() + (r4.getErrors().isEmpty() ? '' : ' ' + r4.getErrors()[0].getStatusCode()));

Sb_Filt__c moved = new Sb_Filt__c(Name = 'skip', Code__c = 'X');
insert moved;
moved.Name = 'moved';
Database.SaveResult r5 = Database.update(moved, false);
out.add('5 update into the conditions ' + r5.isSuccess() + (r5.getErrors().isEmpty() ? '' : ' ' + r5.getErrors()[0].getStatusCode()));

insert new Sb_FiltEq__c(Name = 'check', Code__c = 'Z');
Database.SaveResult r6 = Database.insert(new Sb_FiltEq__c(Name = 'check', Code__c = 'Z'), false);
out.add('6 equals, saved record meets it ' + r6.isSuccess() + (r6.getErrors().isEmpty() ? '' : ' ' + r6.getErrors()[0].getStatusCode() + ' ' + r6.getErrors()[0].getMessage()));
Database.SaveResult r7 = Database.insert(new Sb_FiltEq__c(Name = 'other', Code__c = 'Z'), false);
out.add('7 equals, saved record fails it ' + r7.isSuccess() + (r7.getErrors().isEmpty() ? '' : ' ' + r7.getErrors()[0].getStatusCode()));
Database.SaveResult r8 = Database.insert(new Sb_FiltEq__c(Name = 'CHECK', Code__c = 'Z'), false);
out.add('8 equals, saved record meets it in another case ' + r8.isSuccess() + (r8.getErrors().isEmpty() ? '' : ' ' + r8.getErrors()[0].getStatusCode()));

insert new Sb_FiltEq__c(Name = 'plain', Code__c = 'W');
Database.SaveResult r9 = Database.insert(new Sb_FiltEq__c(Name = 'check', Code__c = 'W'), false);
out.add('9 equals, stored record fails the conditions ' + r9.isSuccess() + (r9.getErrors().isEmpty() ? '' : ' ' + r9.getErrors()[0].getStatusCode()));

Sb_FiltEq__c other = new Sb_FiltEq__c(Name = 'other2', Code__c = 'Z');
insert other;
other.Name = 'check';
Database.SaveResult r10 = Database.update(other, false);
out.add('10 update into the conditions ' + r10.isSuccess() + (r10.getErrors().isEmpty() ? '' : ' ' + r10.getErrors()[0].getStatusCode()));
for (String s : out) System.debug(s);
