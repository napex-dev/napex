// String methods given an index that is negative, past the end or null (substring-index-out-of-range).
List<Integer> ns = new List<Integer>{ -4, -1, 0, 1, 2, 3, 4, 9, null };
for (String s : new List<String>{ 'abc', '' }) {
  for (Integer i : ns) {
    try { System.debug('substring "' + s + '" ' + i + ': [' + s.substring(i) + ']'); } catch (Exception e) { System.debug('substring "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    for (Integer j : ns) {
      try { System.debug('substring "' + s + '" ' + i + ' ' + j + ': [' + s.substring(i, j) + ']'); } catch (Exception e) { System.debug('substring "' + s + '" ' + i + ' ' + j + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    }
  }
}
