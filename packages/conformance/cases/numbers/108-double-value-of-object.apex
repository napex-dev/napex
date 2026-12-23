// Double.valueOf of an Object: numbers and numeric text convert; a boolean or a temporal value throws.
List<Object> inputs = new List<Object>{ true, Date.newInstance(2020, 1, 2), Datetime.newInstanceGmt(2020, 1, 2, 3, 4, 5), Time.newInstance(3, 4, 5, 6), 'abc', '1.5', '12', 3, 5L, 2.50 };
for (Object o : inputs) {
    try {
        System.debug('double ' + Double.valueOf(o));
    } catch (Exception e) {
        System.debug('double ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
for (String s : new List<String>{ 'abc', '1.5', ' 7', '1e2' }) {
    try {
        System.debug('double [' + s + '] ' + Double.valueOf(s));
    } catch (Exception e) {
        System.debug('double [' + s + '] ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
