@IsTest
private class Tst_JsonInner {
    public class Item { public String a; }
    public class Holder { public List<Item> items; public Item one; }

    static void expect(String message, String input, System.Type t) {
        try {
            JSON.deserialize(input, t);
            Assert.fail('Expected a JSONException');
        } catch (JSONException e) {
            Assert.areEqual(message, e.getMessage());
        }
    }

    @IsTest static void objectIntoInnerList() {
        expect('Expected List<Tst_JsonInner.Item> but found { at [line:1, column:2]', '{"items":{"x":1}}', Holder.class);
    }
    @IsTest static void textIntoInnerObject() {
        expect('Expected Tst_JsonInner.Item but found "text" at [line:1, column:2]', '{"one":"text"}', Holder.class);
    }
    @IsTest static void numberIntoInnerObject() {
        expect('Expected Tst_JsonInner.Item but found null at [line:1, column:11]', '{"items":[1]}', Holder.class);
    }
    @IsTest static void topLevelObjectIntoInnerList() {
        expect('Malformed JSON: Expected \'[\' at the beginning of List/Set', '{"a":"b"}', List<Item>.class);
    }
    @IsTest static void innerRoundTrip() {
        Holder h = (Holder) JSON.deserialize('{"items":[{"a":"b"}],"one":{"a":"c"}}', Holder.class);
        Assert.areEqual('b', h.items[0].a);
        Assert.areEqual('c', h.one.a);
    }
}
