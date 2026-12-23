// A Date held in an Object casts to Datetime (a midnight in GMT) and a Datetime to Date.
Object o = Date.newInstance(2021, 1, 16);
System.debug(o instanceof Date);
System.debug(o instanceof Datetime);
Datetime dt = (Datetime) o;
System.debug(dt.formatGMT('yyyy-MM-dd'));
System.debug(dt.formatGMT('yyyy-MM-dd HH:mm:ss'));
System.debug(dt);
System.debug(dt.getTime());
System.debug(dt == Datetime.newInstanceGmt(2021, 1, 16));
Object p = Datetime.newInstanceGmt(2021, 1, 16, 5, 6, 7);
System.debug(p instanceof Date);
System.debug(p instanceof Datetime);
try {
    Date d = (Date) p;
    System.debug(d);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
Object t = Time.newInstance(1, 2, 3, 4);
try {
    Datetime x = (Datetime) t;
    System.debug(x);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
