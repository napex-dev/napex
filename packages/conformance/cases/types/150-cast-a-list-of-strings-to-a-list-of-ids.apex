// A cast of a List<String> to a List<Id>: whether the two share one list, and what an invalid Id does.
Account a = new Account(Name = 'Sb_cast');
insert a;
List<String> strs = new List<String>{ a.Id, null, String.valueOf(a.Id).left(15) };
List<Id> ids = (List<Id>) strs;
System.debug(ids.size());
System.debug(ids[1]);
System.debug(ids[0] == a.Id);
System.debug(String.valueOf(ids[2]).length());
System.debug(strs[2].length());
System.debug(ids === strs);
System.debug(ids == strs);
strs.add(a.Id);
System.debug(ids.size());
Object o = ids;
Object os = strs;
System.debug(o instanceof List<Id>);
System.debug(o instanceof List<String>);
System.debug(os instanceof List<Id>);
System.debug(((List<String>) o).size());
try { List<Id> bad = (List<Id>) new List<String>{ 'abc' }; System.debug(bad); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { List<Id> empty = (List<Id>) new List<String>(); System.debug(empty); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { List<Id> none = (List<Id>) new List<String>{ '' }; System.debug(none); System.debug(none[0] == null); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
List<String> nothing = null;
System.debug((List<Id>) nothing);
try { Object plain = new List<String>{ a.Id }; List<Id> later = (List<Id>) plain; System.debug(later.size()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { Object objs = new List<Object>{ a.Id }; List<Id> later = (List<Id>) objs; System.debug(later.size()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
List<Id> assigned = new List<String>{ a.Id };
System.debug(assigned.size());
assigned.add(a.Id);
System.debug(assigned.size());
