// List<Date>.sort: order, duplicates, nulls, a list taken from a set, the list sorted in place.
List<String> out = new List<String>();
List<Date> two = new List<Date>{ Date.newInstance(2026, 1, 2), Date.newInstance(2025, 1, 2) };
try { two.sort(); out.add('two ' + two); } catch (Exception e) { out.add('two ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Date> many = new List<Date>{ Date.newInstance(2026, 3, 1), Date.newInstance(2025, 12, 31), Date.newInstance(2026, 1, 15), Date.newInstance(2026, 3, 1), Date.newInstance(1999, 5, 5), Date.newInstance(2026, 2, 28) };
try { many.sort(); out.add('many ' + many); } catch (Exception e) { out.add('many ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Date> sorted = new List<Date>{ Date.newInstance(2020, 1, 1), Date.newInstance(2020, 1, 2), Date.newInstance(2020, 1, 3) };
try { sorted.sort(); out.add('already sorted ' + sorted); } catch (Exception e) { out.add('already sorted ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Date> reversed = new List<Date>{ Date.newInstance(2020, 1, 3), Date.newInstance(2020, 1, 2), Date.newInstance(2020, 1, 1) };
try { reversed.sort(); out.add('reversed ' + reversed); } catch (Exception e) { out.add('reversed ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Date> same = new List<Date>{ Date.newInstance(2020, 1, 1), Date.newInstance(2020, 1, 1) };
try { same.sort(); out.add('equal ' + same); } catch (Exception e) { out.add('equal ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Date> one = new List<Date>{ Date.newInstance(2020, 1, 1) };
try { one.sort(); out.add('one ' + one); } catch (Exception e) { out.add('one ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Date> none = new List<Date>();
try { none.sort(); out.add('empty ' + none); } catch (Exception e) { out.add('empty ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Date> withNull = new List<Date>{ Date.newInstance(2026, 1, 2), null, Date.newInstance(2025, 1, 2) };
try { withNull.sort(); out.add('with null ' + withNull); } catch (Exception e) { out.add('with null ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Date> onlyNulls = new List<Date>{ null, null };
try { onlyNulls.sort(); out.add('only nulls ' + onlyNulls); } catch (Exception e) { out.add('only nulls ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Date> nullAndOne = new List<Date>{ Date.newInstance(2020, 1, 1), null };
try { nullAndOne.sort(); out.add('null and one ' + nullAndOne); } catch (Exception e) { out.add('null and one ' + e.getTypeName() + ': ' + e.getMessage()); }
Set<Date> days = new Set<Date>{ Date.newInstance(2026, 6, 1), Date.newInstance(2026, 5, 1), Date.newInstance(2026, 7, 1), Date.newInstance(2026, 5, 1) };
List<Date> fromSet = new List<Date>(days);
try { fromSet.sort(); out.add('from set ' + fromSet); } catch (Exception e) { out.add('from set ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Date> alias = many;
alias.sort();
out.add('alias sees the same list ' + (alias === many) + ' ' + many[0]);
List<Date> built = new List<Date>();
built.add(Date.today().addDays(2));
built.add(Date.today());
built.add(Date.today().addDays(1));
built.sort();
out.add('built by add ordered ' + (built[0] == Date.today()) + (built[1] == Date.today().addDays(1)) + (built[2] == Date.today().addDays(2)));
Datetime asDatetime = Datetime.newInstance(2026, 1, 1);
List<Date> fromDatetime = new List<Date>{ Date.newInstance(2026, 1, 3), asDatetime.date() };
try { fromDatetime.sort(); out.add('date from datetime ' + fromDatetime); } catch (Exception e) { out.add('date from datetime ' + e.getTypeName() + ': ' + e.getMessage()); }
for (String s : out) System.debug(s);
