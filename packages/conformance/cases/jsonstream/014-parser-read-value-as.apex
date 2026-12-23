public class Item { public String name; public Integer count; public List<Item> kids; }
JSONParser p = JSON.createParser('{"a":{"name":"x","count":2,"extra":true},"b":[1,2,3],"c":"str","d":5,"e":null,"f":[{"name":"n"}],"g":{"name":"strict","bogus":1}}');
p.nextToken();
p.nextToken();
p.nextToken();
Item i = (Item) p.readValueAs(Item.class);
System.debug(i.name + ' ' + i.count);
System.debug(p.getCurrentToken());
p.nextToken();
p.nextToken();
System.debug(p.getCurrentToken());
List<Integer> li = (List<Integer>) p.readValueAs(List<Integer>.class);
System.debug(li);
System.debug(p.getCurrentToken());
p.nextToken();
p.nextToken();
System.debug((String) p.readValueAs(String.class));
System.debug(p.getCurrentToken());
p.nextToken();
p.nextToken();
System.debug((Integer) p.readValueAs(Integer.class));
p.nextToken();
p.nextToken();
System.debug(p.getCurrentToken() + ' ' + p.readValueAs(String.class));
p.nextToken();
p.nextToken();
System.debug(((List<Item>) p.readValueAs(List<Item>.class))[0].name);
p.nextToken();
p.nextToken();
try { p.readValueAsStrict(Item.class); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
JSONParser q = JSON.createParser('{"name":"top","count":1}');
System.debug(q.nextToken());
Item top = (Item) q.readValueAs(Item.class);
System.debug(top.name + ' ' + q.getCurrentToken());
JSONParser r = JSON.createParser('{"name":"top","count":1}');
try { r.readValueAs(Item.class); System.debug('no token ok'); } catch (Exception e) { System.debug('no token ' + e.getTypeName() + ': ' + e.getMessage()); }
JSONParser t = JSON.createParser('{"name":"top"}');
t.nextToken();
try { t.readValueAs(null); } catch (Exception e) { System.debug('null type ' + e.getTypeName() + ': ' + e.getMessage()); }
JSONParser u = JSON.createParser('{"name":"top"}');
u.nextToken();
try { Object o = u.readValueAsStrict(Item.class); System.debug(((Item) o).name); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
System.debug(u.getCurrentToken());
JSONParser v = JSON.createParser('{"Name":"Acme"}');
v.nextToken();
Account a = (Account) v.readValueAs(Account.class);
System.debug(a.Name);
JSONParser w = JSON.createParser('{"a":1}');
w.nextToken();
Map<String, Object> m = (Map<String, Object>) w.readValueAs(Map<String, Object>.class);
System.debug(m);
