// List.sort over Strings, Ids and Booleans: case, nulls, empty strings, Ids of different objects.
List<String> out = new List<String>();
List<String> strs = new List<String>{ 'b', 'B', 'a', 'A', '', 'aa', '_', '1' };
try { strs.sort(); out.add('strings ' + strs); } catch (Exception e) { out.add('strings ' + e.getTypeName() + ': ' + e.getMessage()); }
List<String> strNull = new List<String>{ 'b', null, 'a' };
try { strNull.sort(); out.add('strings with null ' + strNull); } catch (Exception e) { out.add('strings with null ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Id> ids = new List<Id>{ '001000000000002AAA', '003000000000001AAA', '001000000000001AAA' };
try { ids.sort(); out.add('ids ' + ids); } catch (Exception e) { out.add('ids ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Id> idNull = new List<Id>{ '001000000000002AAA', null, '001000000000001AAA' };
try { idNull.sort(); out.add('ids with null ' + idNull); } catch (Exception e) { out.add('ids with null ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Boolean> bools = new List<Boolean>{ true, false, true };
try { bools.sort(); out.add('booleans ' + bools); } catch (Exception e) { out.add('booleans ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Boolean> boolOne = new List<Boolean>{ true };
try { boolOne.sort(); out.add('one boolean ' + boolOne); } catch (Exception e) { out.add('one boolean ' + e.getTypeName() + ': ' + e.getMessage()); }
for (String s : out) System.debug(s);
