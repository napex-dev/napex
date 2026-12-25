// What an Email field accepts: shapes on insert and update, on a standard and a custom Email field, what is stored, and the other typed fields.
String say(Database.SaveResult r) {
    if (r.isSuccess()) return 'ok';
    List<String> out = new List<String>();
    for (Database.Error e : r.getErrors()) out.add(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
    return String.join(out, ' ; ');
}
List<String> shapes = new List<String>{
    'not an email', 'a@b', 'a b@c.dk', 'a@b..dk', 'å@b.dk', 'a@b.c', 'a@b.dk', '.a@b.dk', 'a.@b.dk', 'a..b@b.dk',
    'a@.b.dk', 'a@b.dk.', 'a@-b.dk', 'a@b-.dk', 'a@b_c.dk', 'a_@b.dk', '"a b"@c.dk', '"ab"@c.dk', 'a+b@c.dk', 'o\'neil@c.dk',
    'a!#$%&*=?^`{|}~-/@b.dk', 'a(b)@c.dk', 'a,b@c.dk', 'a;b@c.dk', 'a:b@c.dk', 'a<b>@c.dk', 'a[b]@c.dk', 'a\\b@c.dk', 'a"b@c.dk', 'a@@b.dk',
    'a@b@c.dk', '@b.dk', 'a@', 'a', 'a@b.123', 'a@1.2.3.4', 'a@[1.2.3.4]', 'a@localhost', 'a@b.d-k', 'a@b.dk-',
    'a@bø.dk', 'a@b.dø', 'é@b.dk', 'a@b .dk', 'a@b.dk,c@d.dk', 'A.B@C.DK', '  spaced@b.dk  ', ' not@anemail ', '', '   ',
    'a'.repeat(64) + '@b.dk', 'a'.repeat(65) + '@b.dk', 'a@' + 'b'.repeat(63) + '.dk', 'a@' + 'b'.repeat(64) + '.dk',
    'a'.repeat(40) + '@' + 'b'.repeat(40) + '.dk', 'a'.repeat(90), null
};
Integer nth = 0;
for (String x : shapes) {
    nth++;
    Contact c = new Contact(LastName = 'Sb Mail ' + nth, Email = x);
    String inserted = say(Database.insert(c, false));
    Sb_Hist__c t = new Sb_Hist__c(Mail__c = x);
    String custom = say(Database.insert(t, false));
    String stored = inserted == 'ok' ? ' [' + [SELECT Email FROM Contact WHERE Id = :c.Id].Email + ']' : '';
    String storedCustom = custom == 'ok' ? ' [' + [SELECT Mail__c FROM Sb_Hist__c WHERE Id = :t.Id].Mail__c + ']' : '';
    System.debug('[' + x + '] insert ' + inserted + stored + ' || custom ' + custom + storedCustom);
}
Contact held = new Contact(LastName = 'Sb Mail Held', Email = 'held@b.dk');
insert held;
Sb_Hist__c heldTrig = new Sb_Hist__c(Mail__c = 'held@b.dk');
insert heldTrig;
for (String x : new List<String>{ 'not an email', 'a@b', 'a b@c.dk', 'a@b..dk', 'å@b.dk', 'a@b.c', ' ok@b.dk ' }) {
    held.Email = x;
    heldTrig.Mail__c = x;
    System.debug('[' + x + '] update ' + say(Database.update(held, false)) + ' || custom ' + say(Database.update(heldTrig, false)));
}
System.debug('held [' + [SELECT Email FROM Contact WHERE Id = :held.Id].Email + ']');
Contact cased = new Contact(LastName = 'Sb Mail Cased', Email = 'Ab.Cd+Ef@Gh.Example.DK');
insert cased;
System.debug('in memory ' + cased.Email + ' stored ' + [SELECT Email FROM Contact WHERE Id = :cased.Id].Email);
System.debug('found by the upper case ' + [SELECT COUNT() FROM Contact WHERE Email = 'AB.CD+EF@GH.EXAMPLE.DK']);
System.debug('lead ' + say(Database.insert(new Lead(LastName = 'Sb', Company = 'Sb', Email = 'a@b'), false)));
try {
    insert new List<Contact>{ new Contact(LastName = 'Sb a', Email = 'ok@b.dk'), new Contact(LastName = 'Sb b', Email = 'a@b') };
    System.debug('all or none ok');
} catch (DmlException e) {
    System.debug(e.getMessage());
    System.debug(e.getDmlType(0) + ' ' + e.getDmlFieldNames(0) + ' ' + e.getDmlIndex(0));
}
System.debug('phone and url ' + say(Database.insert(new Account(Name = 'Sb Typed', Phone = 'not a phone', Website = 'not a url', Fax = 'x@y'), false)));
Account typed = new Account(Name = 'Sb Typed 2', Phone = ' 12 ', Website = 'http://a b', NumberOfEmployees = 5, AnnualRevenue = 1.23456);
System.debug('typed ' + say(Database.insert(typed, false)));
Account read = [SELECT Phone, Website, AnnualRevenue FROM Account WHERE Id = :typed.Id];
System.debug('[' + read.Phone + '] [' + read.Website + '] ' + read.AnnualRevenue);
