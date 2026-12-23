public class Item {
  public String name;
  public Integer count;
  public Decimal price;
  public Boolean flag;
  public List<String> tags;
  public Item child;
  public Map<String, Integer> byKey;
  public Long big;

}
Item i = (Item) JSON.deserialize('{"NAME": "n", "count": 2, "price": 1.5, "flag": true, "tags": ["a"], "child": {"name": "c"}, "byKey": {"k": 3}, "big": 5, "unknown": 1}', Item.class);
System.debug(i.name + ' ' + i.count + ' ' + i.price + ' ' + i.flag + ' ' + i.tags + ' ' + i.child.name + ' ' + i.byKey + ' ' + i.big);
List<Item> items = (List<Item>) JSON.deserialize('[{"name": "a"}, {"name": "b"}]', List<Item>.class);
System.debug(items.size() + ' ' + items[1].name);
Map<String, Item> byName = (Map<String, Item>) JSON.deserialize('{"k": {"count": 1}}', Map<String, Item>.class);
System.debug(byName.get('k').count);
System.debug(JSON.deserialize('"s"', String.class));
System.debug(JSON.deserialize('3', Integer.class));
System.debug(JSON.deserialize('[1,2]', List<Integer>.class));
Item fromInt = (Item) JSON.deserialize('{"price": 2, "count": "3"}', Item.class);
System.debug(fromInt.price + ' ' + fromInt.count);
