public class Item { public String a; }
public class Holder { public String first; public List<Item> items; public String last; }
for (String input : new List<String>{
    '{"items":{"not":"a list"}}',
    '{"first":"1","items":{"not":"a list"}}',
    '{"first":"1","items":{"not":"a list"},"last":"2"}',
    '{ "first" : "1" ,  "items" : { "not" : "a list" } }',
    '{"first":"1","items":"text"}',
    '{"first":"1","items":5}',
    '{"first":"1","items":true}',
    '{"items":[{"a":"b"},{"a":"c"}, {"a":{"x":1}}]}',
    '{"items":[{"a":"b"},[1]]}',
    '{"items":[{"a":"b"},"text"]}'
}) {
    try {
        JSON.deserialize(input, Holder.class);
        System.debug('ok ' + input);
    } catch (Exception e) {
        System.debug(e.getTypeName() + ' ' + e.getMessage());
    }
}
