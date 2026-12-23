// Unary plus on a null value, alone and on the right of a string concatenation (`'a' + + s`).
String s = null;
Integer i = null;
Boolean b = null;
System.debug('a' + + s);
System.debug('a' + +s + '__' + + i);
System.debug('a' + + b);
String t = 'x';
System.debug('a' + + t);
System.debug(true + '__' + + s);
System.debug('a' + + 'b');
System.debug('a' + + 5);
try { String u = + s; System.debug(u); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { Integer j = + i; System.debug(j); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(1 + + i); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(+ i); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('a' + - i); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
