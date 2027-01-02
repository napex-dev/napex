// String methods given an index that is negative, past the end or null (abbreviate-with-offset-out-of-range).
List<Integer> ns = new List<Integer>{ -4, -1, 0, 1, 2, 3, 4, 9, null };
for (String s : new List<String>{ 'abcdefghij', '' }) {
  for (Integer i : ns) {
    for (Integer j : ns) {
      try { System.debug('abbreviate "' + s + '" ' + i + ' ' + j + ': [' + s.abbreviate(j, i) + ']'); } catch (Exception e) { System.debug('abbreviate "' + s + '" ' + i + ' ' + j + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    }
  }
}
