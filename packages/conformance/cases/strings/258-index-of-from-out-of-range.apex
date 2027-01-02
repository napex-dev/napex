// String methods given an index that is negative, past the end or null (index-of-from-out-of-range).
List<Integer> ns = new List<Integer>{ -4, -1, 0, 1, 2, 3, 4, 9, null };
for (String s : new List<String>{ 'abc', '' }) {
  for (Integer i : ns) {
    try { System.debug('indexOf(a) "' + s + '" ' + i + ': [' + s.indexOf('a', i) + ']'); } catch (Exception e) { System.debug('indexOf(a) "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('indexOf() "' + s + '" ' + i + ': [' + s.indexOf('', i) + ']'); } catch (Exception e) { System.debug('indexOf() "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('indexOfIgnoreCase(a) "' + s + '" ' + i + ': [' + s.indexOfIgnoreCase('a', i) + ']'); } catch (Exception e) { System.debug('indexOfIgnoreCase(a) "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('indexOfIgnoreCase() "' + s + '" ' + i + ': [' + s.indexOfIgnoreCase('', i) + ']'); } catch (Exception e) { System.debug('indexOfIgnoreCase() "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('lastIndexOf(a) "' + s + '" ' + i + ': [' + s.lastIndexOf('a', i) + ']'); } catch (Exception e) { System.debug('lastIndexOf(a) "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('lastIndexOf() "' + s + '" ' + i + ': [' + s.lastIndexOf('', i) + ']'); } catch (Exception e) { System.debug('lastIndexOf() "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('lastIndexOfIgnoreCase(a) "' + s + '" ' + i + ': [' + s.lastIndexOfIgnoreCase('a', i) + ']'); } catch (Exception e) { System.debug('lastIndexOfIgnoreCase(a) "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('lastIndexOfIgnoreCase() "' + s + '" ' + i + ': [' + s.lastIndexOfIgnoreCase('', i) + ']'); } catch (Exception e) { System.debug('lastIndexOfIgnoreCase() "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
  }
}
