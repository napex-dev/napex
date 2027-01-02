// A deserialized Id whose first 15 characters are no Id, or that is empty, inside other values and where it is spelled out; and lists of Ids given to merge and emptyRecycleBin.
public class Row {
  public Id i;
}
void refused(String label, Exception e) { System.debug(label + ' !' + e.getTypeName() + ': ' + e.getMessage()); }
Integer len(Object o) { return String.valueOf(o).length(); }
for (String text : new List<String>{ '001-00000000001AAA', 'abcdefghijklmnoAAA', '000000000000000AAA', '' }) {
  String quoted = '"' + text + '"';
  Id root = (Id) JSON.deserialize(quoted, Id.class);
  try { Row r = (Row) JSON.deserialize('{"i":' + quoted + '}', Row.class); System.debug(text + ' class ' + r + ' json ' + JSON.serialize(r)); } catch (Exception e) { refused(text + ' class', e); }
  try { List<Id> l = (List<Id>) JSON.deserialize('[' + quoted + ']', List<Id>.class); System.debug(text + ' list ' + len(l[0])); System.debug(text + ' list print ' + l); } catch (Exception e) { refused(text + ' list', e); }
  try { List<Id> l = (List<Id>) JSON.deserialize('[' + quoted + ']', List<Id>.class); System.debug(text + ' list json ' + JSON.serialize(l)); } catch (Exception e) { refused(text + ' list json', e); }
  try { Set<Id> s = (Set<Id>) JSON.deserialize('[' + quoted + ']', Set<Id>.class); System.debug(text + ' set ' + s); } catch (Exception e) { refused(text + ' set', e); }
  try { Map<Id, String> m = (Map<Id, String>) JSON.deserialize('{' + quoted + ':"v"}', Map<Id, String>.class); System.debug(text + ' key ' + m + ' json ' + JSON.serialize(m)); } catch (Exception e) { refused(text + ' key', e); }
  try { Map<String, Id> m = (Map<String, Id>) JSON.deserialize('{"k":' + quoted + '}', Map<String, Id>.class); System.debug(text + ' value ' + m + ' json ' + JSON.serialize(m)); } catch (Exception e) { refused(text + ' value', e); }
  try { System.debug(text + ' root json ' + JSON.serialize(root)); } catch (Exception e) { refused(text + ' root json', e); }
  try { List<Id> l = new List<Id>{ root }; System.debug(text + ' new list ' + l); } catch (Exception e) { refused(text + ' new list', e); }
  try { List<Id> l = new List<Id>{ root }; String printed = String.valueOf(l); System.debug(text + ' read after print ' + len(l[0])); } catch (Exception e) { refused(text + ' read after print', e); }
  try { Set<Id> l = new Set<Id>{ root }; String printed = String.valueOf(l); for (Id each : l) System.debug(text + ' walked after print ' + len(each)); } catch (Exception e) { refused(text + ' walked after print', e); }
  try { Account a = new Account(); a.Id = root; System.debug(text + ' record Id ' + a.Id); } catch (Exception e) { refused(text + ' record Id', e); }
  try { Account a = new Account(Id = root); System.debug(text + ' record made ' + a.Id); } catch (Exception e) { refused(text + ' record made', e); }
  try { Contact c = new Contact(); c.AccountId = root; System.debug(text + ' reference ' + c.AccountId); } catch (Exception e) { refused(text + ' reference', e); }
  try { Contact c = new Contact(AccountId = root); System.debug(text + ' reference made ' + c.AccountId); } catch (Exception e) { refused(text + ' reference made', e); }
  try { Contact c = new Contact(); c.put('AccountId', root); System.debug(text + ' reference put ' + c.AccountId); } catch (Exception e) { refused(text + ' reference put', e); }
  try { Map<Id, String> m = new Map<Id, String>{ root => 'v' }; System.debug(text + ' new key ' + m); } catch (Exception e) { refused(text + ' new key', e); }
  try { String s = root; System.debug(text + ' String ' + s); } catch (Exception e) { refused(text + ' String', e); }
  try { Row r = new Row(); r.i = root; System.debug(text + ' assigned ' + r.i); } catch (Exception e) { refused(text + ' assigned', e); }
  try { System.debug(text + ' == itself ' + (root == (Id) JSON.deserialize(quoted, Id.class))); } catch (Exception e) { refused(text + ' == itself', e); }
  try { System.debug(text + ' == other ' + (root == (Id) '001000000000001AAA')); } catch (Exception e) { refused(text + ' == other', e); }
}
Savepoint sp = Database.setSavepoint();
List<Account> accs = new List<Account>{ new Account(Name = 'Sb_Master'), new Account(Name = 'Sb_Merged'), new Account(Name = 'Sb_Gone') };
insert accs;
List<Id> merged = (List<Id>) JSON.deserialize('["' + accs[1].Id + '"]', List<Id>.class);
try { System.debug('merge ' + Database.merge(accs[0], merged)[0].isSuccess() + ' after ' + len(merged[0])); } catch (Exception e) { refused('merge', e); }
delete accs[2];
List<Id> gone = (List<Id>) JSON.deserialize('["' + accs[2].Id + '"]', List<Id>.class);
try { System.debug('emptyRecycleBin ' + Database.emptyRecycleBin(gone)[0].isSuccess() + ' after ' + len(gone[0])); } catch (Exception e) { refused('emptyRecycleBin', e); }
Database.rollback(sp);
