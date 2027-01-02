// String methods given an index that is negative, past the end or null (index-of-char-from-out-of-range).
List<Integer> ns = new List<Integer>{ -4, -1, 0, 1, 2, 3, 4, 9, null };
for (String s : new List<String>{ 'abc', '' }) {
  for (Integer i : ns) {
    try { System.debug('indexOfChar "' + s + '" ' + i + ': [' + s.indexOfChar(97, i) + ']'); } catch (Exception e) { System.debug('indexOfChar "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('lastIndexOfChar "' + s + '" ' + i + ': [' + s.lastIndexOfChar(97, i) + ']'); } catch (Exception e) { System.debug('lastIndexOfChar "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('indexOfChar of "' + s + '" ' + i + ': [' + s.indexOfChar(i) + ']'); } catch (Exception e) { System.debug('indexOfChar of "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('lastIndexOfChar of "' + s + '" ' + i + ': [' + s.lastIndexOfChar(i) + ']'); } catch (Exception e) { System.debug('lastIndexOfChar of "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
  }
}
