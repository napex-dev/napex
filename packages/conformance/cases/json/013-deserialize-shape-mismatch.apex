public class Item { public String a; }
public class Holder { public List<Item> items; public Item one; public List<String> names; }
List<String> inputs = new List<String>{
    '{"items":{"not":"a list"}}',
    '{"items":"text"}',
    '{"items":[1,2]}',
    '{"one":[]}',
    '{"one":"text"}',
    '{"names":{"a":"b"}}',
    '{"names":"text"}'
};
for (String input : inputs) {
    try {
        JSON.deserialize(input, Holder.class);
        System.debug('ok ' + input);
    } catch (Exception e) {
        System.debug(e.getTypeName() + ' ' + e.getMessage());
    }
}
for (String input : new List<String>{ '{"a":"b"}', '"text"', '5' }) {
    try {
        JSON.deserialize(input, List<Item>.class);
        System.debug('ok ' + input);
    } catch (Exception e) {
        System.debug(e.getTypeName() + ' ' + e.getMessage());
    }
}
