// Which FIND terms Search.query takes and which it refuses: escaped and bare reserved characters, operators, short and empty terms.
List<String> terms = new List<String>{
    String.escapeSingleQuotes('^Smith\\ Clark* &Garcia : | ~Clark? J{}nes [] - (Jackson!) + "Johnson"'),
    '(' + String.escapeSingleQuotes('smith\\ clark* &garcia') + ' OR ' + String.escapeSingleQuotes('clark? j{}nes [] (jackson!)') + ' OR ' + String.escapeSingleQuotes('^clark~richards: "johnson"') + ')',
    'smith\\\\ clark*',
    'a\\(b\\)',
    'it\\\'s',
    'clark AND (kent OR jane) AND NOT ben',
    '"john clark" OR jane*',
    'ab',
    'a',
    'a*',
    '*',
    '',
    '   ',
    '(clark',
    '"clark',
    'clark OR',
    '()',
    '{}',
    'smith |',
    'email@example.com'
};
for (String t : terms) {
    String q = 'FIND \'' + t + '\' IN ALL FIELDS RETURNING Account(Id, Name)';
    try {
        List<List<SObject>> found = Search.query(q);
        System.debug('[' + t + '] ok ' + found.size() + ' ' + found[0].size());
    } catch (Exception e) {
        System.debug('[' + t + '] ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
