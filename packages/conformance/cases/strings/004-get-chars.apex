// String.getChars(): the code points of a string as a List<Integer>, how a caller builds Latin-1 bytes from a string.
List<Integer> abc = 'abc'.getChars();
System.debug('abc ' + abc);
System.debug('size ' + abc.size() + ' first ' + abc[0]);
System.debug('empty ' + ''.getChars());
System.debug('empty size ' + ''.getChars().size());
System.debug('line ending ' + ('a\r\nb' + '\r\n').getChars());
System.debug('latin1 ' + 'æøåÆØÅé'.getChars());
System.debug('euro and beyond ' + '€'.getChars());
System.debug('surrogate pair ' + '\uD83D\uDE00'.getChars());
System.debug('surrogate pair size ' + '\uD83D\uDE00'.getChars().size());
System.debug('combining ' + 'e\u0301'.getChars());
System.debug('type ' + ((Object) abc instanceof List<Integer>));
abc.add(100);
System.debug('copy is separate ' + 'abc'.getChars().size());
for (Integer c : 'A;'.getChars()) System.debug('loop ' + c + ' ' + String.fromCharArray(new List<Integer>{ c }));
String nothing = null;
try { System.debug(nothing.getChars()); } catch (Exception e) { System.debug('null: ' + e.getTypeName() + ': ' + e.getMessage()); }
String big = '';
for (Integer i = 0; i < 20; i++) big += 'xy';
System.debug('forty ' + big.getChars().size());
String joined = String.fromCharArray('hi'.getChars());
System.debug('round trip ' + joined);
