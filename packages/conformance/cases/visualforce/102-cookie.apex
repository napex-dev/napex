// Cookie: its three constructors, every getter, nulls, encoding, printing and equality.
List<String> out = new List<String>();
Cookie five = new Cookie('counter', '1', '/p', -1, true);
out.add('five ' + five.getName() + ' ' + five.getValue() + ' ' + five.getPath() + ' ' + five.getMaxAge() + ' ' + five.isSecure());
out.add('five defaults ' + five.getDomain() + ' ' + five.getSameSite() + ' ' + five.isHttpOnly());
Cookie six = new Cookie('n', 'v', '/', 0, false, 'Lax');
out.add('six ' + six.getSameSite() + ' ' + six.isHttpOnly() + ' ' + six.isSecure() + ' ' + six.getMaxAge());
Cookie seven = new Cookie('n', 'v', '/', 60, true, 'Strict', true);
out.add('seven ' + seven.getSameSite() + ' ' + seven.isHttpOnly() + ' ' + seven.getDomain());
Cookie odd = new Cookie('a b@c', 'x y@z;=%', 'p q', 60, false);
out.add('odd name [' + odd.getName() + '] value [' + odd.getValue() + '] path [' + odd.getPath() + ']');
Cookie empty = new Cookie('e', '', '', null, false);
out.add('empty [' + empty.getValue() + '] [' + empty.getPath() + '] ' + empty.getMaxAge());
try { Cookie c = new Cookie('n', null, null, -1, false); out.add('null value [' + c.getValue() + '] [' + c.getPath() + ']'); } catch (Exception e) { out.add('null value ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Cookie c = new Cookie(null, 'v', null, -1, false); out.add('null name ' + c.getName()); } catch (Exception e) { out.add('null name ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Cookie c = new Cookie('', 'v', null, -1, false); out.add('empty name [' + c.getName() + ']'); } catch (Exception e) { out.add('empty name ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Cookie c = new Cookie('n', 'v', null, -1, null); out.add('null secure ' + c.isSecure()); } catch (Exception e) { out.add('null secure ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Cookie c = new Cookie('n', 'v', null, -1, false, null); out.add('null samesite ' + c.getSameSite()); } catch (Exception e) { out.add('null samesite ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Cookie c = new Cookie('n', 'v', null, -1, false, 'bogus'); out.add('bogus samesite ' + c.getSameSite()); } catch (Exception e) { out.add('bogus samesite ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Cookie c = new Cookie('n', 'v', null, -1, false, 'None'); out.add('insecure none ' + c.getSameSite() + ' ' + c.isSecure()); } catch (Exception e) { out.add('insecure none ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Cookie c = new Cookie('n', 'v', null, -1, false, 'Lax', null); out.add('null httponly ' + c.isHttpOnly()); } catch (Exception e) { out.add('null httponly ' + e.getTypeName() + ' ' + e.getMessage()); }
out.add('toString ' + five);
out.add('equals same ' + (five == new Cookie('counter', '1', '/p', -1, true)) + ' self ' + (five == five));
System.Cookie qualified = five;
out.add('qualified ' + (qualified === five));
for (String s : out) System.debug(s);
