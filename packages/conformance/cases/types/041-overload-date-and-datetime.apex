class Fmt {
    String day(Datetime value) { return value == null ? 'dt:null' : 'dt:' + value.formatGmt('yyyy-MM-dd HH:mm'); }
    String day(Date value) { return value == null ? 'd:null' : 'd:' + String.valueOf(value); }
    String num(Decimal value) { return 'dec:' + value; }
    String num(Long value) { return 'long:' + value; }
    String num(Double value) { return 'dbl:' + value; }
    String obj(Object value) { return 'obj:' + value; }
    String obj(String value) { return 'str:' + value; }
}
List<String> out = new List<String>();
Fmt f = new Fmt();
Date d = Date.newInstance(2026, 3, 4);
Datetime dt = Datetime.newInstanceGmt(2026, 3, 4, 5, 6, 7);
Date nullDate = null;
out.add('date ' + f.day(d));
out.add('datetime ' + f.day(dt));
out.add('null date var ' + f.day(nullDate));
Contact c = new Contact(LastName = 'Ovl', Birthdate = d);
out.add('sobject date field ' + f.day(c.Birthdate));
c.Birthdate = null;
out.add('sobject null date field ' + f.day(c.Birthdate));
Event e = new Event(ActivityDateTime = dt);
out.add('sobject datetime field ' + f.day(e.ActivityDateTime));
Integer i = 3;
out.add('integer ' + f.num(i));
out.add('long ' + f.num(3L));
out.add('decimal ' + f.num(3.5));
out.add('double ' + f.num(Double.valueOf('3.5')));
out.add('string to obj ' + f.obj('x'));
out.add('id to obj ' + f.obj(UserInfo.getUserId()).left(7));
out.add('integer to obj ' + f.obj(4));
for (String s : out) System.debug(s);
