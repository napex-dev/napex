// Which characters a backslash may precede in the text of a query, in a LIKE pattern and outside one (#346).
String outcome(String condition) {
    try {
        Database.countQuery('SELECT COUNT() FROM Account WHERE ' + condition);
        return 'ok';
    } catch (Exception e) {
        return e.getTypeName() + ': ' + e.getMessage();
    }
}
String taken = '';
for (Integer c = 33; c < 127; c++) {
    String ch = String.fromCharArray(new List<Integer>{ c });
    if (ch == 'u') continue;
    if (outcome('Name LIKE \'a\\' + ch + 'b\'') == 'ok') taken += ch;
}
System.debug('like takes ' + taken);
