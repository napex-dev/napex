// List<Object>.sort holding Dates, numbers, strings and mixes: what sorts and the message of what does not.
List<String> out = new List<String>();
List<Object> dates = new List<Object>{ Date.newInstance(2026, 1, 2), Date.newInstance(2025, 1, 2) };
try { dates.sort(); out.add('dates as Object ' + dates); } catch (Exception e) { out.add('dates as Object ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Object> ints = new List<Object>{ 3, 1, 2 };
try { ints.sort(); out.add('integers as Object ' + ints); } catch (Exception e) { out.add('integers as Object ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Object> strs = new List<Object>{ 'b', 'a' };
try { strs.sort(); out.add('strings as Object ' + strs); } catch (Exception e) { out.add('strings as Object ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Object> intAndStr = new List<Object>{ 1, 'a' };
try { intAndStr.sort(); out.add('integer and string ' + intAndStr); } catch (Exception e) { out.add('integer and string ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Object> dateAndStr = new List<Object>{ Date.newInstance(2026, 1, 2), 'a' };
try { dateAndStr.sort(); out.add('date and string ' + dateAndStr); } catch (Exception e) { out.add('date and string ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Object> dateAndDatetime = new List<Object>{ Date.newInstance(2026, 1, 2), Datetime.newInstanceGmt(2026, 1, 1, 0, 0, 0) };
try { dateAndDatetime.sort(); out.add('date and datetime ' + dateAndDatetime); } catch (Exception e) { out.add('date and datetime ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Object> intAndDecimal = new List<Object>{ 2, 1.5 };
try { intAndDecimal.sort(); out.add('integer and decimal ' + intAndDecimal); } catch (Exception e) { out.add('integer and decimal ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Object> intAndLong = new List<Object>{ 2, 1L };
try { intAndLong.sort(); out.add('integer and long ' + intAndLong); } catch (Exception e) { out.add('integer and long ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Object> withNull = new List<Object>{ Date.newInstance(2026, 1, 2), null };
try { withNull.sort(); out.add('date and null ' + withNull); } catch (Exception e) { out.add('date and null ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Object> lists = new List<Object>{ new List<Integer>{ 2 }, new List<Integer>{ 1 } };
try { lists.sort(); out.add('lists ' + lists); } catch (Exception e) { out.add('lists ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Object> maps = new List<Object>{ new Map<String, Integer>{ 'a' => 1 }, new Map<String, Integer>{ 'b' => 2 } };
try { maps.sort(); out.add('maps ' + maps); } catch (Exception e) { out.add('maps ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Object> oneMap = new List<Object>{ new Map<String, Integer>{ 'a' => 1 } };
try { oneMap.sort(); out.add('one map ' + oneMap); } catch (Exception e) { out.add('one map ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Object> oneNonComparable = new List<Object>{ new Account(Name = 'a') };
try { oneNonComparable.sort(); out.add('one SObject in Object list ' + oneNonComparable.size()); } catch (Exception e) { out.add('one SObject in Object list ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Object> sobjects = new List<Object>{ new Account(Name = 'b'), new Account(Name = 'a') };
try { sobjects.sort(); out.add('SObjects in Object list ' + ((Account) sobjects[0]).Name); } catch (Exception e) { out.add('SObjects in Object list ' + e.getTypeName() + ': ' + e.getMessage()); }
for (String s : out) System.debug(s);
