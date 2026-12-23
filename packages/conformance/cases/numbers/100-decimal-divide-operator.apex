List<String> out = new List<String>();
Decimal one = 1; Decimal three = 3; Decimal zero = 0;
List<List<Decimal>> pairs = new List<List<Decimal>>{
  new List<Decimal>{ 1, 3 }, new List<Decimal>{ 2, 3 }, new List<Decimal>{ 10, 4 }, new List<Decimal>{ 1.50, 2 },
  new List<Decimal>{ 1.0, 8 }, new List<Decimal>{ 100, 7 }, new List<Decimal>{ -1, 3 }, new List<Decimal>{ 1, -3 }, new List<Decimal>{ -7.5, -2 },
  new List<Decimal>{ 0, 5 }, new List<Decimal>{ 1.123456789, 3 }, new List<Decimal>{ Decimal.valueOf('12345678901234567890'), 7 }, new List<Decimal>{ 0.000001, 3 }, new List<Decimal>{ 5.00, 2.0 }, new List<Decimal>{ 22, 7.000 }
};
for (List<Decimal> p : pairs) { Decimal q = p[0] / p[1]; out.add(p[0] + ' / ' + p[1] + ' = ' + q + ' scale ' + q.scale()); }
Decimal d = 10.5; Integer i = 4; Long l = 3;
out.add('decimal/integer ' + (d / i) + ' ' + (d / i).scale());
out.add('integer/decimal ' + (i / d));
out.add('decimal/long ' + (d / l));
out.add('integer/integer ' + (7 / 2));
out.add('decimal literal ' + (1.0 / 3));
Decimal acc = 100; acc /= 3; out.add('compound ' + acc + ' ' + acc.scale());
acc = 10; acc /= 4; out.add('compound exact ' + acc);
for (List<Decimal> p : new List<List<Decimal>>{ new List<Decimal>{ 1, 0 }, new List<Decimal>{ 0, 0 }, new List<Decimal>{ -5, 0.0 } }) {
  try { out.add('zero ' + (p[0] / p[1])); } catch (Exception e) { out.add('zero ' + e.getTypeName() + ' ' + e.getMessage()); }
}
try { out.add('integer zero ' + (d / 0)); } catch (Exception e) { out.add('integer zero ' + e.getTypeName() + ' ' + e.getMessage()); }
Decimal nul = null;
try { out.add('null ' + (d / nul)); } catch (Exception e) { out.add('null ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('null numerator ' + (nul / d)); } catch (Exception e) { out.add('null numerator ' + e.getTypeName() + ' ' + e.getMessage()); }
out.add('vs divide ' + (one / three) + ' ' + one.divide(three, 10) + ' ' + one.divide(three, 2));
for (String s : out) System.debug(s);
