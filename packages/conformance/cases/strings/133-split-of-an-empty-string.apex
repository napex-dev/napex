// What split gives for an empty String and for one that is only separators.
for (String s : new List<String>{ '', ';', ';;', 'a;', ' ' }) {
    List<String> parts = s.split(';');
    System.debug('[' + s + '] ' + parts.size() + ' ' + parts);
}
System.debug(''.split('').size() + ' ' + ''.split(';', 2).size() + ' ' + ''.split(';', -1).size() + ' ' + ''.split(' ').size());
System.debug(Pattern.compile(';').split('').size());
