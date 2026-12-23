// A dynamic SOQL bind that names a local declared in a block that has ended by the time the query runs.
insert new Account(Name = 'Sb_bind');
void run(String title, String kind) {
    String q = 'SELECT COUNT() FROM Account WHERE Name = ';
    try {
        if (kind == 'if') {
            String inIf = 'Sb_bind';
            q += ':inIf';
        } else if (kind == 'for') {
            for (String looped : new List<String>{ 'Sb_bind' }) q += ':looped';
        } else if (kind == 'nested') {
            { { String deep = 'Sb_bind'; q += ':deep'; } }
        }
        System.debug(title + ' ' + Database.countQuery(q));
    } catch (Exception e) {
        System.debug(title + ' ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
run('if', 'if');
run('for', 'for');
run('nested', 'nested');
String count(String bind) {
    try {
        return String.valueOf(Database.countQuery('SELECT COUNT() FROM Account WHERE Name = :' + bind));
    } catch (Exception e) {
        return e.getMessage();
    }
}
void more() {
    for (Integer i = 0; i < 1; i++) {
        String inBody = 'Sb_bind';
    }
    Integer n = 0;
    while (n < 1) {
        String inWhile = 'Sb_bind';
        n++;
    }
    for (String each : new List<String>{ 'Sb_bind' }) {
        String copy = each;
    }
    {
        String twice = 'none';
    }
    {
        String twice = 'Sb_bind';
    }
    try {
        System.debug('for body ' + Database.countQuery('SELECT COUNT() FROM Account WHERE Name = :inBody'));
        System.debug('while body ' + Database.countQuery('SELECT COUNT() FROM Account WHERE Name = :inWhile'));
        System.debug('for each body ' + Database.countQuery('SELECT COUNT() FROM Account WHERE Name = :copy'));
        System.debug('declared twice ' + Database.countQuery('SELECT COUNT() FROM Account WHERE Name = :twice'));
        System.debug('for each variable ' + Database.countQuery('SELECT COUNT() FROM Account WHERE Name = :each'));
        System.debug('declared later ' + Database.countQuery('SELECT COUNT() FROM Account WHERE Name = :later'));
    } catch (Exception e) {
        System.debug(e.getMessage());
    }
    String later = 'Sb_bind';
    try {
        System.debug('of the caller ' + count('later'));
    } catch (Exception e) {
        System.debug(e.getMessage());
    }
}
more();
if (true) {
    String early = 'Sb_bind';
}
try {
    System.debug('top level ' + Database.countQuery('SELECT COUNT() FROM Account WHERE Name = :early'));
} catch (Exception e) {
    System.debug('top level ' + e.getMessage());
}
for (String round : new List<String>{ 'first', 'second' }) {
    try {
        if (round == 'first') {
            String kept = 'Sb_bind';
        }
        System.debug(round + ' ' + Database.countQuery('SELECT COUNT() FROM Account WHERE Name = :kept'));
    } catch (Exception e) {
        System.debug(round + ' ' + e.getMessage());
    }
}
