// Where the refusal of a malformed email stands in the order of a save (trigger Dml_MailTrg, the validation rule Sbg_Guard).
String say(Database.SaveResult r) {
    if (r.isSuccess()) return 'ok';
    List<String> out = new List<String>();
    for (Database.Error e : r.getErrors()) out.add(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
    return String.join(out, ' ; ');
}
System.debug('before trigger fixes it ' + say(Database.insert(new Contact(LastName = 'Sbmail fix', Email = 'a@b'), false)));
System.debug('before trigger breaks it ' + say(Database.insert(new Contact(LastName = 'Sbmail break', Email = 'a@b.dk'), false)));
System.debug('left as given ' + say(Database.insert(new Contact(LastName = 'Sbmail seen', Email = 'a@b'), false)));
System.debug('with addError ' + say(Database.insert(new Contact(LastName = 'Sbmail error', Email = 'a@b'), false)));
System.debug('without LastName ' + say(Database.insert(new Contact(Email = 'a@b'), false)));
System.debug('with a reference not there ' + say(Database.insert(new Contact(LastName = 'Sbmail seen', Email = 'a@b', AccountId = '001000000000001AAA'), false)));
System.debug('with a text too long ' + say(Database.insert(new Contact(LastName = 'Sbmail seen', Email = 'a@b', Title = 'x'.repeat(200)), false)));
Contact c = new Contact(LastName = 'Sbmail rule', Email = 'a@b.dk');
insert c;
c.Department = 'Sbg refuse';
c.Email = 'a@b';
System.debug('with a validation rule ' + say(Database.update(c, false)));
c.Department = null;
c.LastName = 'Sbmail break';
c.Email = 'a@b.dk';
System.debug('before update trigger breaks it ' + say(Database.update(c, false)));
System.debug('title before email ' + say(Database.insert(new Contact(Title = 'x'.repeat(200), LastName = 'Sbmail seen', Email = 'a@b'), false)));
System.debug('escaped ' + say(Database.insert(new Contact(LastName = 'Sb Esc', Email = ' A&B \'<c>@D.dk '), false)));
System.debug('insert with an Id ' + say(Database.insert(new Contact(Id = '003000000000001AAA', LastName = 'Sb Id', Email = 'a@b'), false)));
System.debug('update without an Id ' + say(Database.update(new Contact(LastName = 'Sb No Id', Email = 'a@b'), false)));
System.debug('breaks it without a required name ' + say(Database.insert(new Contact(LastName = 'Sbmail break', Email = 'a@b.dk', Title = 'x'.repeat(200)), false)));
try { insert new Contact(LastName = 'Sbmail break', Email = 'a@b.dk'); } catch (DmlException e) { System.debug(e.getMessage()); System.debug(e.getDmlType(0) + ' ' + e.getDmlFieldNames(0)); }
