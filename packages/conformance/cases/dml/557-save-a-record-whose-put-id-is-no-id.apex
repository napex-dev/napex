// A record whose Id was put as text that is no Id: what each DML statement says.
for (String text : new List<String>{ 'text' }) {
    Account a = new Account(Name = 'x');
    a.put('Id', text);
    try { update a; System.debug('update ok'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
    try { delete a; System.debug('delete ok'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
    try { insert a; System.debug('insert ok'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
    Database.SaveResult r = Database.update(a, false);
    System.debug(r.isSuccess() ? 'ok' : r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage());
}
Account b = new Account(Name = 'y');
b.put('Id', 'a@b.co');
System.debug('held ' + b.Id + ' ' + b.get('Id'));
