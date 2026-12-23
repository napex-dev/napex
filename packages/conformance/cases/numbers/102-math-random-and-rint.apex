// Math.random (a Double in [0, 1), a new value each call) and Math.rint (the nearest integer, a tie to the even one).
List<String> out = new List<String>();
Boolean inRange = true;
Set<Double> seen = new Set<Double>();
for (Integer i = 0; i < 50; i++) {
    Double d = Math.random();
    if (d < 0 || d >= 1) inRange = false;
    seen.add(d);
}
out.add('random in range ' + inRange + ' distinct ' + (seen.size() > 40));
Object o = Math.random();
out.add('random type ' + (o instanceof Double) + ' ' + (o instanceof Decimal));
out.add('rint 2.5 ' + Math.rint(2.5));
out.add('rint 3.5 ' + Math.rint(3.5));
out.add('rint -2.5 ' + Math.rint(-2.5));
out.add('rint 2.4 ' + Math.rint(2.4));
out.add('rint 2.6 ' + Math.rint(2.6));
out.add('rint 0.5 ' + Math.rint(0.5));
out.add('rint -0.4 ' + Math.rint(-0.4));
out.add('rint int ' + Math.rint(7));
out.add('rint decimal ' + Math.rint(Decimal.valueOf('1234.5')));
out.add('rint double ' + Math.rint(1234.5d));
out.add('rint expression ' + (Math.rint(2.5 * 100) + '5551234'));
Double drawn = Math.rint(Math.random() * 1000);
out.add('rint of random ' + (drawn >= 0 && drawn <= 1000) + ' ' + (drawn == Math.floor(drawn)));
Object r = Math.rint(2.5d);
out.add('rint type ' + (r instanceof Double) + ' ' + (r instanceof Decimal));
try {
    Decimal n = null;
    Math.rint(n);
    out.add('rint null no error');
} catch (Exception e) { out.add('rint null ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
