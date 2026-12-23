public class Holder { public String s; public String t; public Integer i; }
List<String> out = new List<String>();
for (String j : new List<String>{ '{"s":1}', '{"s":1.5}', '{"s":-3}', '{"s":1e3}', '{"s":12345678901234567890}', '{"s":true}', '{"s":null}', '{"s":"x"}', '{"s":[1]}', '{"s":{"a":1}}', '{"s":0.10}' }) {
  try { Holder h = (Holder) JSON.deserialize(j, Holder.class); out.add(j + ' -> ' + h.s); } catch (Exception e) { out.add(j + ' ' + e.getTypeName() + ' ' + e.getMessage()); }
}
try { Account a = (Account) JSON.deserialize('{"Name":123}', Account.class); out.add('sobject field ' + a.Name); } catch (Exception e) { out.add('sobject field ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Account a = (Account) JSON.deserialize('{"Name":1.50}', Account.class); out.add('sobject field decimal ' + a.Name); } catch (Exception e) { out.add('sobject field decimal ' + e.getTypeName() + ' ' + e.getMessage()); }
try { List<String> l = (List<String>) JSON.deserialize('[1, 2.5, "a"]', List<String>.class); out.add('list ' + l); } catch (Exception e) { out.add('list ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Map<String, String> m = (Map<String, String>) JSON.deserialize('{"a":1,"b":2.5}', Map<String, String>.class); out.add('map ' + m); } catch (Exception e) { out.add('map ' + e.getTypeName() + ' ' + e.getMessage()); }
try { String s = (String) JSON.deserialize('42', String.class); out.add('bare ' + s); } catch (Exception e) { out.add('bare ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
