// String methods given an index that is negative, past the end or null (left-right-mid-char-at-out-of-range).
List<Integer> ns = new List<Integer>{ -4, -1, 0, 1, 2, 3, 4, 9, null };
for (String s : new List<String>{ 'abc', '' }) {
  for (Integer i : ns) {
    try { System.debug('left "' + s + '" ' + i + ': [' + s.left(i) + ']'); } catch (Exception e) { System.debug('left "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('right "' + s + '" ' + i + ': [' + s.right(i) + ']'); } catch (Exception e) { System.debug('right "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('charAt "' + s + '" ' + i + ': [' + s.charAt(i) + ']'); } catch (Exception e) { System.debug('charAt "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    for (Integer j : ns) {
      try { System.debug('mid "' + s + '" ' + i + ' ' + j + ': [' + s.mid(i, j) + ']'); } catch (Exception e) { System.debug('mid "' + s + '" ' + i + ' ' + j + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    }
  }
}
