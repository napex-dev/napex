// Date.valueOf and Datetime.valueOf take an Object: what each kind of value gives. The overload is chosen by the declared type, so a String held in an Object is refused too.
List<Object> inputs = new List<Object>{ Date.newInstance(2020, 1, 2), Datetime.newInstanceGmt(2020, 1, 2, 3, 4, 5), 7, 7L, 1.5, true, null, '2020-01-02', '2020-01-02 03:04:05', 'abc' };
for (Object o : inputs) {
    try {
        System.debug('date [' + o + '] ' + Date.valueOf(o));
    } catch (Exception e) {
        System.debug('date [' + o + '] ' + e.getTypeName() + ': ' + e.getMessage());
    }
    try {
        System.debug('datetime [' + o + '] ' + Datetime.valueOf(o));
    } catch (Exception e) {
        System.debug('datetime [' + o + '] ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
String text = '2020-01-02';
System.debug('date of a String ' + Date.valueOf(text));