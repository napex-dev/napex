// List<Datetime>.sort and List<Time>.sort: order, equal values, nulls.
List<String> out = new List<String>();
List<Datetime> dts = new List<Datetime>{ Datetime.newInstanceGmt(2026, 1, 2, 10, 0, 0), Datetime.newInstanceGmt(2026, 1, 2, 9, 59, 59), Datetime.newInstanceGmt(2025, 12, 31, 23, 0, 0), Datetime.newInstanceGmt(2026, 1, 2, 10, 0, 0) };
try { dts.sort(); out.add('datetimes ' + dts); } catch (Exception e) { out.add('datetimes ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Datetime> dtNull = new List<Datetime>{ Datetime.newInstanceGmt(2026, 1, 2, 10, 0, 0), null, Datetime.newInstanceGmt(2025, 1, 1, 0, 0, 0) };
try { dtNull.sort(); out.add('datetimes with null ' + dtNull); } catch (Exception e) { out.add('datetimes with null ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Datetime> dtOne = new List<Datetime>{ Datetime.newInstanceGmt(2026, 1, 2, 10, 0, 0) };
try { dtOne.sort(); out.add('one datetime ' + dtOne); } catch (Exception e) { out.add('one datetime ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Datetime> dtEmpty = new List<Datetime>();
try { dtEmpty.sort(); out.add('no datetimes ' + dtEmpty); } catch (Exception e) { out.add('no datetimes ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Datetime> millis = new List<Datetime>{ Datetime.newInstance(1700000000500L), Datetime.newInstance(1700000000100L), Datetime.newInstance(1700000000300L) };
try { millis.sort(); out.add('milliseconds ' + (millis[0].getTime()) + ' ' + (millis[1].getTime()) + ' ' + (millis[2].getTime())); } catch (Exception e) { out.add('milliseconds ' + e.getTypeName() + ': ' + e.getMessage()); }

List<Time> times = new List<Time>{ Time.newInstance(13, 0, 0, 0), Time.newInstance(1, 30, 0, 0), Time.newInstance(13, 0, 0, 1), Time.newInstance(0, 0, 0, 0) };
try { times.sort(); out.add('times ' + times); } catch (Exception e) { out.add('times ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Time> timeNull = new List<Time>{ Time.newInstance(9, 0, 0, 0), null, Time.newInstance(8, 0, 0, 0) };
try { timeNull.sort(); out.add('times with null ' + timeNull); } catch (Exception e) { out.add('times with null ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Time> timeOne = new List<Time>{ Time.newInstance(9, 0, 0, 0) };
try { timeOne.sort(); out.add('one time ' + timeOne); } catch (Exception e) { out.add('one time ' + e.getTypeName() + ': ' + e.getMessage()); }
for (String s : out) System.debug(s);
