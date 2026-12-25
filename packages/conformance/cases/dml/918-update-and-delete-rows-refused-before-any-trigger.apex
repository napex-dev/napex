// An all-or-none update and delete whose rows are refused at different stages: whether the other rows still reach their checks and triggers (trigger Dml_MailTrg).
void report(String label, DmlException e) {
    List<String> out = new List<String>();
    for (Integer i = 0; i < e.getNumDml(); i++) out.add(e.getDmlIndex(i) + ' ' + e.getDmlType(i));
    System.debug(label + ' ' + String.join(out, ' ; '));
}
Contact a = new Contact(LastName = 'Sbmail upd a');
Contact b = new Contact(LastName = 'Sbmail upd b');
Contact gone = new Contact(LastName = 'Sbmail upd gone');
insert new List<Contact>{ a, b, gone };
delete gone;
a.Title = 'changed';
try { update new List<Contact>{ a, new Contact(LastName = 'Sbmail upd c') }; } catch (DmlException e) { report('good, no id', e); }
try { update new List<Contact>{ new Contact(Id = a.Id, LastName = null), gone }; } catch (DmlException e) { report('missing, deleted', e); }
try { update new List<Contact>{ gone, new Contact(Id = b.Id, Email = 'a@b') }; } catch (DmlException e) { report('deleted, email', e); }
System.debug('title kept ' + [SELECT Title FROM Contact WHERE Id = :a.Id].Title);
try { delete new List<Contact>{ a, gone }; } catch (DmlException e) { report('delete good, deleted', e); }
System.debug('still there ' + [SELECT COUNT() FROM Contact WHERE Id = :a.Id]);
