// A deserialized Id, of odd form or not, put into the Id field, looked up in a Set or Map after it was printed, and given to findDuplicatesByIds.
Integer len(Object o) { return String.valueOf(o).length(); }
void refused(String label, Exception e) { System.debug(label + ' !' + e.getTypeName() + ': ' + e.getMessage()); }
for (String text : new List<String>{ '001000000000001AAA', '001000000000001', '001-00000000001AAA', 'abcdefghijklmnoAAA', '000000000000000AAA', '' }) {
  Id root = (Id) JSON.deserialize('"' + text + '"', Id.class);
  Id other = '001000000000002AAA';
  String label = '[' + text + ']';
  try { Account a = new Account(); a.put('Id', root); System.debug(label + ' put ' + a.get('Id')); System.debug(label + ' put read ' + a.Id); } catch (Exception e) { refused(label + ' put', e); }
  try { SObject a = new Account(); a.put('Id', (Object) root); System.debug(label + ' put on SObject ' + a.Id); } catch (Exception e) { refused(label + ' put on SObject', e); }
  try { Account a = new Account(); a.put(Account.Id, root); System.debug(label + ' put by field ' + a.Id); } catch (Exception e) { refused(label + ' put by field', e); }
  try { Set<Id> s = new Set<Id>{ root }; System.debug(label + ' contains ' + s.contains(root)); } catch (Exception e) { refused(label + ' contains', e); }
  try { Set<Id> s = new Set<Id>{ root }; String printed = String.valueOf(s); System.debug(label + ' contains after print ' + s.contains(root)); } catch (Exception e) { refused(label + ' contains after print', e); }
  try { Set<Id> s = new Set<Id>{ root }; String printed = String.valueOf(s); System.debug(label + ' other after print ' + s.contains(other)); } catch (Exception e) { refused(label + ' other after print', e); }
  try { Set<Id> s = new Set<Id>{ root }; String printed = JSON.serialize(s); System.debug(label + ' contains after json ' + s.contains(root)); } catch (Exception e) { refused(label + ' contains after json', e); }
  try { Set<Id> s = new Set<Id>{ root }; String printed = String.valueOf(s); s.add(root); System.debug(label + ' added after print ' + s.size()); } catch (Exception e) { refused(label + ' added after print', e); }
  try { Set<Id> s = new Set<Id>{ root }; String printed = String.valueOf(s); System.debug(label + ' removed after print ' + s.remove(root) + ' ' + s.size()); } catch (Exception e) { refused(label + ' removed after print', e); }
  try { Set<Id> s = new Set<Id>{ root }; String printed = String.valueOf(s); System.debug(label + ' containsAll after print ' + s.containsAll(new List<Id>{ root })); } catch (Exception e) { refused(label + ' containsAll after print', e); }
  try { List<Id> l = new List<Id>{ root }; String printed = String.valueOf(l); System.debug(label + ' list after print ' + l.contains(root) + ' ' + l.indexOf(root)); } catch (Exception e) { refused(label + ' list after print', e); }
  try { Map<Id, String> m = new Map<Id, String>{ root => 'v' }; String printed = String.valueOf(m); System.debug(label + ' map after print ' + m.containsKey(root) + ' ' + m.get(root)); } catch (Exception e) { refused(label + ' map after print', e); }
  try { Map<Id, String> m = new Map<Id, String>{ root => 'v' }; String printed = String.valueOf(m.keySet()); System.debug(label + ' map after keys print ' + m.containsKey(root) + ' ' + m.get(root)); } catch (Exception e) { refused(label + ' map after keys print', e); }
}
Savepoint sp = Database.setSavepoint();
List<Sb_Dupe__c> dupes = new List<Sb_Dupe__c>{ new Sb_Dupe__c(Name = 'Sb_made', Code__c = 'Sb_made'), new Sb_Dupe__c(Name = 'Sb_made other', Code__c = 'Sb_made other') };
insert dupes;
List<Id> made = (List<Id>) JSON.deserialize('["' + dupes[0].Id + '"]', List<Id>.class);
System.debug('before ' + len(made[0]));
try { System.debug('by id ' + Datacloud.FindDuplicatesByIds.findDuplicatesByIds(made).size()); } catch (Exception e) { refused('by id', e); }
System.debug('after ' + len(made[0]));
for (String text : new List<String>{ 'abcdefghijklmnoAAA', '000000000000000AAA', '' }) {
  List<Id> odd = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  try { System.debug('[' + text + '] by id ' + Datacloud.FindDuplicatesByIds.findDuplicatesByIds(odd).size()); } catch (Exception e) { refused('[' + text + '] by id', e); }
  try { System.debug('[' + text + '] after ' + len(odd[0])); } catch (Exception e) { refused('[' + text + '] after', e); }
}
Database.rollback(sp);
