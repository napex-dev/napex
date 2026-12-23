// DmlOptions.allowFieldTruncation: text longer than its field is cut to the field's length instead of refused.
List<String> out = new List<String>();
String longName = 'x'.repeat(300);
Database.DmlOptions truncating = new Database.DmlOptions();
truncating.allowFieldTruncation = true;
Database.DmlOptions strict = new Database.DmlOptions();
strict.allowFieldTruncation = false;
Account a = new Account(Name = longName);
Database.SaveResult r = Database.insert(a, truncating);
out.add('truncating insert ' + r.isSuccess() + ' length ' + [SELECT Name FROM Account WHERE Id = :a.Id].Name.length());
out.add('record in memory ' + a.Name.length());
Account b = new Account(Name = longName);
Database.SaveResult r2 = Database.insert(b, strict);
out.add('not truncating insert ' + r2.isSuccess() + ' ' + (r2.isSuccess() ? '' : r2.getErrors()[0].getStatusCode() + ''));
a.Name = 'y'.repeat(400);
Database.SaveResult r3 = Database.update(a, truncating);
out.add('truncating update ' + r3.isSuccess() + ' length ' + [SELECT Name FROM Account WHERE Id = :a.Id].Name.length());
Account c = new Account(Name = 'ok', Phone = '1'.repeat(60), Description = 'd'.repeat(33000));
Database.SaveResult r4 = Database.insert(c, truncating);
out.add('phone and description ' + r4.isSuccess());
if (r4.isSuccess()) {
  Account back = [SELECT Phone, Description FROM Account WHERE Id = :c.Id];
  out.add('phone length ' + back.Phone.length() + ' description length ' + back.Description.length());
} else {
  out.add('error ' + r4.getErrors()[0].getStatusCode() + ' ' + r4.getErrors()[0].getMessage().left(60));
}
List<Database.SaveResult> rs = Database.insert(new List<Account>{ new Account(Name = longName), new Account(Name = 'short') }, truncating);
out.add('list ' + rs[0].isSuccess() + ' ' + rs[1].isSuccess());
for (String s : out) System.debug(s);
