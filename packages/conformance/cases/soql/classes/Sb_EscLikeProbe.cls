// Bracket queries with escapes, as a deployed class answers them (case soql/521).
public class Sb_EscLikeProbe {
    static String keys(List<Account> rows) {
        String found = '';
        for (Account row : rows) found += row.AccountNumber + ',';
        return '{' + found + '}';
    }
    public static void ask() {
        System.debug('Name LIKE \'Sb a\\_b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\_b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
        System.debug('Name LIKE \'Sb a\\%b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\%b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
        System.debug('Name LIKE \'Sb a\\\\b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\\b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
        System.debug('Name LIKE \'Sb a\\\\_b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\\_b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
        System.debug('Name LIKE \'Sb a\\\'b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\'b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
        System.debug('Name LIKE \'Sb a\\nb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\nb' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
        System.debug('Name LIKE \'Sb a\\Nb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\Nb' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
        System.debug('Name LIKE \'Sb a\\tb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\tb' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
        System.debug('Name LIKE \'Sb a\\"b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\"b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
        System.debug('Name LIKE \'Sb a\\u005Fb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\u005Fb' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
        System.debug('Name LIKE \'Sb a\\\\\\\'b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\\\'b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
        System.debug('Name LIKE \'Sb%\\_b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb%\_b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
        System.debug('Name = \'Sb a\\\\b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\\b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
        System.debug('Name = \'Sb a\\\'b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\'b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
        System.debug('Name = \'Sb a\\nb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\nb' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
        System.debug('Name IN (\'Sb a\\\\b\')' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name IN ('Sb a\\b') AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
    }
}
