// What a save keeps of whitespace around a value, by field type: a long text area (Account.Description), a text area (Account.BillingStreet), a text (Account.Name) and an email-like single line (dlrs writes an error log ending in a line break).
List<String> values = new List<String>{ 'plain', 'x\n', '\nx', ' y ', 'a\nb\n', '\n', '  ', 'tab\t', 'z\r\n', ' lead' };
Integer i = 0;
for (String v : values) {
    Account a = new Account(Name = 'ws ' + i + ' ' + (v == null ? '' : v.replace('\n', 'N').replace('\r', 'R').replace('\t', 'T')), Description = v, BillingStreet = v);
    insert a;
    Account r = [SELECT Name, Description, BillingStreet FROM Account WHERE Id = :a.Id];
    System.debug(i + ' desc [' + (r.Description == null ? 'null' : r.Description.replace('\n', '\\n').replace('\r', '\\r').replace('\t', '\\t')) + '] street [' + (r.BillingStreet == null ? 'null' : r.BillingStreet.replace('\n', '\\n').replace('\r', '\\r').replace('\t', '\\t')) + '] in-memory desc same ' + (a.Description == v));
    i++;
}
Account n = new Account(Name = 'ws name ');
insert n;
System.debug('name [' + [SELECT Name FROM Account WHERE Id = :n.Id].Name + ']');
Account updated = new Account(Name = 'ws upd', Description = 'first');
insert updated;
updated.Description = 'second\n';
update updated;
System.debug('updated [' + [SELECT Description FROM Account WHERE Id = :updated.Id].Description.replace('\n', '\\n') + ']');
