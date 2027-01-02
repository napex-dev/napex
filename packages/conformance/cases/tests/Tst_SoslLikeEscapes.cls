// Which records a LIKE or = with an escape finds in a SOSL filter, in brackets and through Search.query (#346).
@IsTest
private class Tst_SoslLikeEscapes {
    static void seed() {
        List<String> names = new List<String>{ 'Sb a_b', 'Sb aXb', 'Sb a%b', 'Sb a\\b', 'Sb a\\_b', 'Sb a\\\\b', 'Sb a\\%b' };
        List<Account> made = new List<Account>();
        for (Integer i = 0; i < names.size(); i++) made.add(new Account(Name = names[i], AccountNumber = String.valueOf(i + 1)));
        insert made;
        Test.setFixedSearchResults(new List<Id>(new Map<Id, Account>(made).keySet()));
    }
    static String keys(List<SObject> rows) {
        String found = '';
        for (SObject row : rows) found += (String) row.get('AccountNumber') + ',';
        return '{' + found + '}';
    }
    @IsTest
    static void inBrackets() {
        seed();
        List<String> out = new List<String>();
        out.add('Name LIKE \'Sb a_b\'' + ' ' + keys([FIND 'abc' IN ALL FIELDS RETURNING Account(AccountNumber WHERE Name LIKE 'Sb a_b' ORDER BY AccountNumber)][0]));
        out.add('Name LIKE \'Sb a\\_b\'' + ' ' + keys([FIND 'abc' IN ALL FIELDS RETURNING Account(AccountNumber WHERE Name LIKE 'Sb a\_b' ORDER BY AccountNumber)][0]));
        out.add('Name LIKE \'Sb a\\%b\'' + ' ' + keys([FIND 'abc' IN ALL FIELDS RETURNING Account(AccountNumber WHERE Name LIKE 'Sb a\%b' ORDER BY AccountNumber)][0]));
        out.add('Name LIKE \'Sb a\\\\b\'' + ' ' + keys([FIND 'abc' IN ALL FIELDS RETURNING Account(AccountNumber WHERE Name LIKE 'Sb a\\b' ORDER BY AccountNumber)][0]));
        out.add('Name LIKE \'Sb a\\\\_b\'' + ' ' + keys([FIND 'abc' IN ALL FIELDS RETURNING Account(AccountNumber WHERE Name LIKE 'Sb a\\_b' ORDER BY AccountNumber)][0]));
        out.add('Name LIKE \'Sb a\\u005C_b\'' + ' ' + keys([FIND 'abc' IN ALL FIELDS RETURNING Account(AccountNumber WHERE Name LIKE 'Sb a\u005C_b' ORDER BY AccountNumber)][0]));
        out.add('Name = \'Sb a\\\\b\'' + ' ' + keys([FIND 'abc' IN ALL FIELDS RETURNING Account(AccountNumber WHERE Name = 'Sb a\\b' ORDER BY AccountNumber)][0]));
        System.assertEquals('', String.join(out, '; '));
    }
    @IsTest
    static void throughSearchQuery() {
        seed();
        List<String> out = new List<String>();
        for (String c : new List<String>{ 'Name LIKE \'Sb a_b\'', 'Name LIKE \'Sb a\\_b\'', 'Name LIKE \'Sb a\\%b\'', 'Name LIKE \'Sb a\\\\b\'', 'Name LIKE \'Sb a\\\\_b\'', 'Name LIKE \'Sb a\\u005C_b\'', 'Name = \'Sb a\\\\b\'', 'Name = \'Sb a\\_b\'', 'Name = \'Sb a\\%b\'' }) {
            try {
                out.add(c + ' ' + keys(Search.query('FIND \'abc\' IN ALL FIELDS RETURNING Account(AccountNumber WHERE ' + c + ' ORDER BY AccountNumber)')[0]));
            } catch (Exception e) {
                out.add(c + ' ' + e.getTypeName() + ': ' + e.getMessage());
            }
        }
        System.assertEquals('', String.join(out, '; '));
    }
}
