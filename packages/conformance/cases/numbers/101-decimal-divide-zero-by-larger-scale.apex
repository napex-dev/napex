List<String> out = new List<String>();
List<List<Decimal>> pairs = new List<List<Decimal>>{
  new List<Decimal>{ 0, 2.50 }, new List<Decimal>{ 0.0, 3.125 }, new List<Decimal>{ 0.00, 1.5 }, new List<Decimal>{ 0, 0.001 },
  new List<Decimal>{ 0.0, 2.5 }, new List<Decimal>{ 0.00, 2 }, new List<Decimal>{ 0, -2.50 }, new List<Decimal>{ 0.0, -3.125 },
  new List<Decimal>{ -0.0, 3.125 }, new List<Decimal>{ 0, 2.5000000000 }
};
for (List<Decimal> p : pairs) { Decimal q = p[0] / p[1]; out.add(p[0] + ' / ' + p[1] + ' = ' + q + ' scale ' + q.scale()); }
Decimal z = 0; Decimal d = 2.50;
Decimal acc = z; acc /= d; out.add('compound ' + acc + ' ' + acc.scale());
out.add('integer zero / decimal ' + (0 / d) + ' ' + (0 / d).scale());
for (String s : out) System.debug(s);
