// Integer.valueOf of an Object that holds no number: a boolean throws, a string or a number converts.
List<Object> inputs = new List<Object>{ true, false, '12', 3.7, 5L, -3.7, '-4' };
for (Object o : inputs) {
    try {
        System.debug('integer ' + Integer.valueOf(o));
    } catch (Exception e) {
        System.debug('integer ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
