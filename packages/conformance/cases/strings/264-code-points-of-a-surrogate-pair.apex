// Code point methods and charAt at each index of a String that holds a surrogate pair.
String s = 'a😀b';
Set<String> surplus = new Set<String>{ '0,4', '1,3', '3,-3', '4,-4' };
System.debug('length: ' + s.length());
for (Integer i = -1; i <= 5; i++) {
  try { System.debug('charAt ' + i + ': ' + s.charAt(i)); } catch (Exception e) { System.debug('charAt ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { System.debug('codePointAt ' + i + ': ' + s.codePointAt(i)); } catch (Exception e) { System.debug('codePointAt ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { System.debug('codePointBefore ' + i + ': ' + s.codePointBefore(i)); } catch (Exception e) { System.debug('codePointBefore ' + i + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
  for (Integer j = -4; j <= 5; j++) {
    if (j >= i) { try { System.debug('codePointCount ' + i + ' ' + j + ': ' + s.codePointCount(i, j)); } catch (Exception e) { System.debug('codePointCount ' + i + ' ' + j + ': ' + e.getTypeName() + ': ' + e.getMessage()); } }
    if (!surplus.contains(i + ',' + j)) try { System.debug('offsetByCodePoints ' + i + ' ' + j + ': ' + s.offsetByCodePoints(i, j)); } catch (Exception e) { System.debug('offsetByCodePoints ' + i + ' ' + j + ': ' + e.getTypeName() + ': ' + e.getMessage()); }
  }
}
