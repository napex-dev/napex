// Which comparisons see a 15-character Id and its 18-character form as one, by the types behind them.
String s15 = '001000000000001';
String s18 = '001000000000001AAA';
Id i = s15;
Object oId = (Id) s15;
Object oText = s15;
System.debug('Id to String ' + String.valueOf(i) + ' ' + String.valueOf(oId) + ' ' + String.valueOf(oText));
System.debug('1 ' + (i == s15) + ' ' + (i == s18) + ' ' + (s18 == i));
System.debug('2 ' + (oId == s15) + ' ' + (oId == s18) + ' ' + (s15 == oId) + ' ' + (s18 == oId));
System.debug('3 ' + (oText == s15) + ' ' + (oText == s18) + ' ' + (oText == i) + ' ' + (i == oText));
System.debug('4 ' + (s15 == s18) + ' ' + (oId == oText) + ' ' + (oText == oId));
System.debug('5 ' + oId.equals(s18) + ' ' + i.equals(s18) + ' ' + s18.equals(i) + ' ' + s18.equals(oId));
System.debug('6 ' + (oId != s18) + ' ' + (oId != oText));
try { System.assertEquals(i, s15); System.debug('a1 passes'); } catch (Exception e) { System.debug('a1 ' + e.getMessage()); }
try { System.assertEquals(s18, i); System.debug('a2 passes'); } catch (Exception e) { System.debug('a2 ' + e.getMessage()); }
System.debug('equalsIgnoreCase ' + s18.equalsIgnoreCase(s15) + ' compare ' + (s15 < s18));
List<Object> objs = new List<Object>{ oText };
System.debug('boxed list ' + objs.contains(s18) + ' ' + (objs == new List<Object>{ s18 }));
System.debug('set ' + new Set<Object>{ oId }.contains(s18) + ' ' + new Set<Id>{ i }.contains(s18) + ' ' + new Set<String>{ s18 }.contains(i));
System.debug('list ' + new List<Object>{ oId }.contains(s18) + ' ' + new List<Id>{ i }.equals(new List<String>{ s18 }));
Map<Id, String> byId = new Map<Id, String>{ i => 'found' };
System.debug('map ' + byId.get(s18) + ' ' + byId.get(Id.valueOf(s18)));
