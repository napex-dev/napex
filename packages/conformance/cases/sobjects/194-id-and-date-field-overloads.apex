// Overloads picked by the static types of Id, Date and Datetime fields, null or not, and the arithmetic and text of those fields.
class Picker {
    String of(Id x) { return 'Id ' + x; }
    String of(String x) { return 'String ' + x; }
    String dated(Date x) { return 'Date ' + x; }
    String dated(Datetime x) { return 'Datetime ' + x; }
}
Picker p = new Picker();
Contact c = new Contact();
System.debug(p.of(c.Id));
System.debug(p.of(c.AccountId));
System.debug(p.dated(c.Birthdate));
System.debug(p.dated(c.CreatedDate));
System.debug(p.dated(c.LastActivityDate));
c.Birthdate = Date.newInstance(2020, 1, 31);
System.debug(p.dated(c.Birthdate));
System.debug(c.Birthdate + 1);
System.debug('born ' + c.Birthdate);
List<Contact> cs = new List<Contact>{ new Contact() };
System.debug(p.of(cs[0].OwnerId));
System.debug(p.dated(cs[0].Birthdate));
System.debug(p.dated(new Contact(Account = new Account()).Account.CreatedDate));
Object o = c.Birthdate;
System.debug(o instanceof Date);
System.debug(o instanceof Datetime);
Datetime widened = c.Birthdate;
System.debug(widened);
String text = c.AccountId;
System.debug(text);
System.debug(String.valueOf(c.Birthdate));
System.debug(String.valueOf(c.Id));
