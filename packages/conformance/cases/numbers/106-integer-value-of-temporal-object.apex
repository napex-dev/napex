// Integer.valueOf of an Object that holds a Date, Datetime or Time names the value as Java prints it.
List<Object> inputs = new List<Object>{ Date.newInstance(2020, 1, 2), Datetime.newInstanceGmt(2020, 1, 2, 3, 4, 5), Time.newInstance(3, 4, 5, 6), Datetime.newInstanceGmt(2020, 7, 2, 3, 4, 5) };
for (Object o : inputs) {
    try {
        System.debug(Integer.valueOf(o));
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
}
