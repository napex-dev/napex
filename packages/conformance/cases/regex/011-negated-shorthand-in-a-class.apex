// \S, \H and \V inside a character class: [\s\S] matches anything, and a class may mix them with other members.
System.debug('1 ' + '<style a>x\ny</style>z'.replaceAll('(?i)<style[^>]*>[\\s\\S]*?</style>', ''));
System.debug('2 ' + 'a b\tc'.replaceAll('[\\S]', '#'));
System.debug('3 ' + 'a b\tc'.replaceAll('[^\\S]', '#'));
System.debug('4 ' + 'ab 12'.replaceAll('[\\d\\S]', '#'));
System.debug('5 ' + 'a b\nc'.replaceAll('[\\H]', '#'));
System.debug('6 ' + 'a b\nc'.replaceAll('[\\V]', '#'));
System.debug('7 ' + 'x1 y2'.replaceAll('[a-z\\S]', '#'));
System.debug('8 ' + 'a\u00A0b'.replaceAll('[\\S]', '#').length());
