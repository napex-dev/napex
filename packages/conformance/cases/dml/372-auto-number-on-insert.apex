// An AutoNumber field, custom or Name, has no value on the record that was inserted, only in a query; the value follows the display format, and update, undelete and clone(preserveAutonumber) keep it.
Sb_Auto__c a = new Sb_Auto__c(Name = 'one');
insert a;
System.debug(a.Ref__c);
System.debug(a.Plain__c);
// The fields with date tokens are not queried: their value depends on the time of day here (packages/stdlib/test/auto-number.test.ts).
Sb_Auto__c q = [SELECT Name, Ref__c, Plain__c FROM Sb_Auto__c WHERE Id = :a.Id];
System.debug(Pattern.matches('REF-\\d{6}', q.Ref__c));
System.debug(Pattern.matches('[1-9]\\d*', q.Plain__c));
System.debug([SELECT COUNT() FROM Sb_Auto__c WHERE Ref__c = :q.Ref__c]);

Sb_Parent__c p = new Sb_Parent__c(Name = 'P');
insert p;
Sb_Child__c child = new Sb_Child__c(Parent__c = p.Id);
insert child;
System.debug(child.Name);
System.debug(Pattern.matches('C-\\d{4,}', [SELECT Name FROM Sb_Child__c WHERE Id = :child.Id].Name));

a.Name = 'renamed';
update a;
System.debug([SELECT Ref__c FROM Sb_Auto__c WHERE Id = :a.Id].Ref__c == q.Ref__c);
delete a;
undelete a;
System.debug([SELECT Ref__c FROM Sb_Auto__c WHERE Id = :a.Id].Ref__c == q.Ref__c);

System.debug(q.clone(false, true, false, false).isSet('Ref__c'));
System.debug(q.clone().isSet('Ref__c'));
System.debug(q.clone(false, true, false, true).Ref__c == q.Ref__c);
Sb_Auto__c copy = q.clone(false, true, false, true);
insert copy;
System.debug(copy.Ref__c == q.Ref__c);
System.debug([SELECT Ref__c FROM Sb_Auto__c WHERE Id = :copy.Id].Ref__c == q.Ref__c);
