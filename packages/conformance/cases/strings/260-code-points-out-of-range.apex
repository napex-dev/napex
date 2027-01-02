// String methods given an index that is negative, past the end or null (code-points-out-of-range).
List<Integer> ns = new List<Integer>{ -4, -1, 0, 1, 2, 3, 4, 9, null };
for (String s : new List<String>{ 'abc', '' }) {
  for (Integer i : ns) {
    try { System.debug('codePointAt "' + s + '" ' + i + ': [' + s.codePointAt(i) + ']'); } catch (Exception e) { System.debug('codePointAt "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('codePointBefore "' + s + '" ' + i + ': [' + s.codePointBefore(i) + ']'); } catch (Exception e) { System.debug('codePointBefore "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    for (Integer j : ns) {
      try { System.debug('codePointCount "' + s + '" ' + i + ' ' + j + ': [' + s.codePointCount(i, j) + ']'); } catch (Exception e) { System.debug('codePointCount "' + s + '" ' + i + ' ' + j + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
      try { System.debug('offsetByCodePoints "' + s + '" ' + i + ' ' + j + ': [' + s.offsetByCodePoints(i, j) + ']'); } catch (Exception e) { System.debug('offsetByCodePoints "' + s + '" ' + i + ' ' + j + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    }
  }
}
