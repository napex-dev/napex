// JSON.deserialize of an object into a Map whose keys are not Strings.
Map<Integer, String> m = (Map<Integer, String>) JSON.deserialize('{"2":"b","1":"a","-3":"c"}', Map<Integer, String>.class);
System.debug(m);
System.debug(m.get(1));
System.debug(JSON.serialize(m));
for (String text : new List<String>{ '{}', '{"a":"b"}', '{"1.5":"b"}', '{" 1":"b"}', '{"":"b"}', '{"9999999999":"b"}', '{"1":null}' }) {
    try {
        System.debug(text + ' ' + JSON.deserialize(text, Map<Integer, String>.class));
    } catch (Exception e) {
        System.debug(text + ' ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
