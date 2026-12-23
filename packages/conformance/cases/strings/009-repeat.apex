// String.repeat(n) and repeat(separator, n).
List<String> out = new List<String>();
out.add('a ' + 'ab'.repeat(3));
out.add('b ' + 'ab'.repeat(',', 3));
out.add('c ' + 'ab'.repeat(',', 1));
out.add('d [' + 'ab'.repeat(',', 0) + ']');
out.add('e [' + ''.repeat(',', 3) + ']');
try { out.add('f ' + 'ab'.repeat(null, 2)); } catch (Exception e) { out.add('f ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('g ' + 'ab'.repeat(',', -1)); } catch (Exception e) { out.add('g ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('h ' + 'ab'.repeat(',', null)); } catch (Exception e) { out.add('h ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('i ' + 'ab'.repeat(-1)); } catch (Exception e) { out.add('i ' + e.getTypeName() + ' ' + e.getMessage()); }
out.add('j [' + 'ab'.repeat(0) + ']');
out.add('k ' + 'ab'.repeat('', 2));
for (String s : out) System.debug(s);
