// String methods given an index that is negative, past the end or null (widths-and-counts-out-of-range).
List<Integer> ns = new List<Integer>{ -4, -1, 0, 1, 2, 3, 4, 9, null };
for (String s : new List<String>{ 'abc', '' }) {
  for (Integer i : ns) {
    try { System.debug('abbreviate "' + s + '" ' + i + ': [' + s.abbreviate(i) + ']'); } catch (Exception e) { System.debug('abbreviate "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('center "' + s + '" ' + i + ': [' + s.center(i) + ']'); } catch (Exception e) { System.debug('center "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('center pad "' + s + '" ' + i + ': [' + s.center(i, '*') + ']'); } catch (Exception e) { System.debug('center pad "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('leftPad "' + s + '" ' + i + ': [' + s.leftPad(i) + ']'); } catch (Exception e) { System.debug('leftPad "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('leftPad pad "' + s + '" ' + i + ': [' + s.leftPad(i, '*') + ']'); } catch (Exception e) { System.debug('leftPad pad "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('rightPad "' + s + '" ' + i + ': [' + s.rightPad(i) + ']'); } catch (Exception e) { System.debug('rightPad "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('rightPad pad "' + s + '" ' + i + ': [' + s.rightPad(i, '*') + ']'); } catch (Exception e) { System.debug('rightPad pad "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('repeat "' + s + '" ' + i + ': [' + s.repeat(i) + ']'); } catch (Exception e) { System.debug('repeat "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('repeat sep "' + s + '" ' + i + ': [' + s.repeat(',', i) + ']'); } catch (Exception e) { System.debug('repeat sep "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('split "' + s + '" ' + i + ': [' + s.split('b', i) + ']'); } catch (Exception e) { System.debug('split "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('levenshtein "' + s + '" ' + i + ': [' + s.getLevenshteinDistance('a', i) + ']'); } catch (Exception e) { System.debug('levenshtein "' + s + '" ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
  }
}
