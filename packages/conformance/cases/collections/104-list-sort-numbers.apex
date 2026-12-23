// List.sort over numbers: Integer, Long, Decimal, Double, with nulls, negatives and mixed scale.
List<String> out = new List<String>();
List<Integer> ints = new List<Integer>{ 3, -1, 2, 2, 0 };
try { ints.sort(); out.add('integers ' + ints); } catch (Exception e) { out.add('integers ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Integer> intNull = new List<Integer>{ 3, null, 1 };
try { intNull.sort(); out.add('integers with null ' + intNull); } catch (Exception e) { out.add('integers with null ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Long> longs = new List<Long>{ 3000000000L, -5L, 7L };
try { longs.sort(); out.add('longs ' + longs); } catch (Exception e) { out.add('longs ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Decimal> decs = new List<Decimal>{ 2.5, 1.5, -3.25, 1.50, 10 };
try { decs.sort(); out.add('decimals ' + decs); } catch (Exception e) { out.add('decimals ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Decimal> decNull = new List<Decimal>{ 2.5, null, 1.5 };
try { decNull.sort(); out.add('decimals with null ' + decNull); } catch (Exception e) { out.add('decimals with null ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Decimal> decOne = new List<Decimal>{ 1.5 };
try { decOne.sort(); out.add('one decimal ' + decOne); } catch (Exception e) { out.add('one decimal ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Double> dbls = new List<Double>{ 2.5, 1.5, -0.5 };
try { dbls.sort(); out.add('doubles ' + dbls); } catch (Exception e) { out.add('doubles ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Decimal> mixedScale = new List<Decimal>{ 1.10, 1.1, 1.01 };
try { mixedScale.sort(); out.add('mixed scale ' + mixedScale); } catch (Exception e) { out.add('mixed scale ' + e.getTypeName() + ': ' + e.getMessage()); }
for (String s : out) System.debug(s);
