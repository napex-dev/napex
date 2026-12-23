// JSON.deserialize of a string into Date, Datetime and Time: which spellings are accepted.
List<String> texts = new List<String>{ '2018-8-28', '2018-08-28', '2018-08-28T14:24:22Z', '2018-08-28T22:24:22+08:00', '2018-08-28T14:24:22.123Z', '2018-08-28 14:24:22', '14:24:22.123Z', 'abc', '' };
for (String s : texts) {
    for (Type t : new List<Type>{ Date.class, Datetime.class, Time.class }) {
        try {
            Object o = JSON.deserialize('"' + s + '"', t);
            System.debug(t.getName() + ' [' + s + '] ' + o);
        } catch (Exception e) {
            System.debug(t.getName() + ' [' + s + '] ' + e.getTypeName() + ': ' + e.getMessage());
        }
    }
}
