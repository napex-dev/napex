String xml = '<w:tr>1<w:tr>2';
for (Integer cursor : new List<Integer>{-1, 0, 5, 6, 7, 8, 14, 99}) {
  System.debug(cursor + ':' + xml.lastIndexOf('<w:tr>', cursor));
}
System.debug('ababa'.lastIndexOf('aba', 2));
System.debug('ababa'.lastIndexOf('ABA', 4));
System.debug(''.lastIndexOf('a', 0));
for (Integer cursor : new List<Integer>{-1, 0, 2, 9}) {
  System.debug(cursor + ':empty=' + 'abc'.lastIndexOf('', cursor));
}
String needle = null;
Integer pos = null;
try { System.debug(xml.lastIndexOf(needle, 1)); }
catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(xml.lastIndexOf('1', pos)); }
catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
