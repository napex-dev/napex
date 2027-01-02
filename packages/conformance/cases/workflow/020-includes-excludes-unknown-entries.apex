// Which entries of a joined value INCLUDES and EXCLUDES read: defined and undefined, held by a row or not, on an open and a restricted list.
List<Sb_FiltType__c> rows = new List<Sb_FiltType__c>();
for (String text : new List<String>{ 'Red', 'Green', 'Red;Green', 'Reddish', 'x y', 'Reddish;x y', 'Red;Reddish', null, 'Green;x y' }) {
    rows.add(new Sb_FiltType__c(Name = String.valueOf((Integer) rows.size() + 1), Multi__c = text));
}
insert rows;
for (Sb_FiltType__c r : [SELECT Name, Multi__c FROM Sb_FiltType__c ORDER BY Name]) System.debug(r.Name + ' holds ' + r.Multi__c);
List<Sb_Wf__c> others = new List<Sb_Wf__c>();
for (String text : new List<String>{ 'A', 'B', 'A;B', null }) {
    others.add(new Sb_Wf__c(Name = String.valueOf((Integer) others.size() + 1), Tags__c = text));
}
insert others;
for (Sb_Wf__c r : [SELECT Name, Tags__c FROM Sb_Wf__c ORDER BY Name]) System.debug(r.Name + ' holds ' + r.Tags__c);
// next transaction
String say(String operator, Boolean negated, String written) {
    String condition = 'Multi__c ' + operator + ' (' + written + ')';
    try {
        String names = '';
        for (SObject r : Database.query('SELECT Name FROM Sb_FiltType__c WHERE ' + (negated ? '(NOT ' + condition + ')' : condition) + ' ORDER BY Name')) names += (String) r.get('Name');
        return names;
    } catch (Exception e) {
        return e.getTypeName() + ': ' + e.getMessage();
    }
}
for (String written : new List<String>{
    '\'Red\'',
    '\'Blue\'',
    '\'Reddish\'',
    '\'zzz\'',
    '\'Dark Red\'',
    '\'x y\'',
    '\'Red;Red\'',
    '\'Red;Blue\'',
    '\'Red;Reddish\'',
    '\'Red;zzz\'',
    '\'Blue;Red\'',
    '\'Blue;Blue\'',
    '\'Blue;Reddish\'',
    '\'Blue;zzz\'',
    '\'Reddish;Red\'',
    '\'Reddish;Blue\'',
    '\'Reddish;Reddish\'',
    '\'Reddish;zzz\'',
    '\'zzz;Red\'',
    '\'zzz;Blue\'',
    '\'zzz;Reddish\'',
    '\'zzz;zzz\''
}) {
    System.debug('open ' + written + ' in=' + say('INCLUDES', false, written) + ' ex=' + say('EXCLUDES', false, written) + ' notin=' + say('INCLUDES', true, written) + ' notex=' + say('EXCLUDES', true, written));
}
// next transaction
String say(String operator, Boolean negated, String written) {
    String condition = 'Multi__c ' + operator + ' (' + written + ')';
    try {
        String names = '';
        for (SObject r : Database.query('SELECT Name FROM Sb_FiltType__c WHERE ' + (negated ? '(NOT ' + condition + ')' : condition) + ' ORDER BY Name')) names += (String) r.get('Name');
        return names;
    } catch (Exception e) {
        return e.getTypeName() + ': ' + e.getMessage();
    }
}
for (String written : new List<String>{
    '\'Green;Red\'',
    '\'Blue;Dark Red\'',
    '\'Dark Red;Red\'',
    '\'x y;Reddish\'',
    '\'Reddish;x y\'',
    '\'zzz;yyy\'',
    '\'yyy;zzz\'',
    '\'Reddish;Dark\'',
    '\'Red;Blue;zzz\'',
    '\'Red;zzz;Blue\'',
    '\'Blue;Red;zzz\'',
    '\'Blue;zzz;Red\'',
    '\'zzz;Red;Blue\'',
    '\'zzz;Blue;Red\'',
    '\'Red;Reddish;zzz\'',
    '\'Reddish;x y;zzz\'',
    '\'Red;Green;zzz\'',
    '\'Red;Green;Blue\'',
    '\'zzz;yyy;qqq\'',
    '\'zzz;yyy;Red\'',
    '\'Dark Red;zzz\'',
    '\'red;ZZZ\''
}) {
    System.debug('open ' + written + ' in=' + say('INCLUDES', false, written) + ' ex=' + say('EXCLUDES', false, written) + ' notin=' + say('INCLUDES', true, written) + ' notex=' + say('EXCLUDES', true, written));
}
// next transaction
String say(String operator, Boolean negated, String written) {
    String condition = 'Multi__c ' + operator + ' (' + written + ')';
    try {
        String names = '';
        for (SObject r : Database.query('SELECT Name FROM Sb_FiltType__c WHERE ' + (negated ? '(NOT ' + condition + ')' : condition) + ' ORDER BY Name')) names += (String) r.get('Name');
        return names;
    } catch (Exception e) {
        return e.getTypeName() + ': ' + e.getMessage();
    }
}
for (String written : new List<String>{
    '\'Red;zzz\', \'Blue;zzz\'',
    '\'zzz\', \'Reddish;zzz\'',
    '\'zzz;yyy\', \'\'',
    '\'zzz\', \'yyy\'',
    '\'Blue;zzz\', \'Green\''
}) {
    System.debug('open ' + written + ' in=' + say('INCLUDES', false, written) + ' ex=' + say('EXCLUDES', false, written) + ' notin=' + say('INCLUDES', true, written) + ' notex=' + say('EXCLUDES', true, written));
}
// next transaction
String say(String operator, Boolean negated, String written) {
    String condition = 'Tags__c ' + operator + ' (' + written + ')';
    try {
        String names = '';
        for (SObject r : Database.query('SELECT Name FROM Sb_Wf__c WHERE ' + (negated ? '(NOT ' + condition + ')' : condition) + ' ORDER BY Name')) names += (String) r.get('Name');
        return names;
    } catch (Exception e) {
        return e.getTypeName() + ': ' + e.getMessage();
    }
}
for (String written : new List<String>{
    '\'A\'',
    '\'C\'',
    '\'zzz\'',
    '\'A;B\'',
    '\'A;C\'',
    '\'C;A\'',
    '\'A;zzz\'',
    '\'zzz;A\'',
    '\'C;zzz\'',
    '\'zzz;C\'',
    '\'zzz;yyy\'',
    '\'zzz;zzz\'',
    '\'A;B;zzz\'',
    '\'A;C;zzz\'',
    '\'C;C\'',
    '\'a;ZZZ\'',
    '\'A;zzz\', \'C;zzz\''
}) {
    System.debug('restricted ' + written + ' in=' + say('INCLUDES', false, written) + ' ex=' + say('EXCLUDES', false, written) + ' notin=' + say('INCLUDES', true, written) + ' notex=' + say('EXCLUDES', true, written));
}
// next transaction
Sb_FiltType__c gone = new Sb_FiltType__c(Name = 'g', Multi__c = 'Gone');
Sb_FiltType__c was = new Sb_FiltType__c(Name = 'w', Multi__c = 'Was');
insert new List<Sb_FiltType__c>{ gone, was, new Sb_FiltType__c(Name = 'o', Pick__c = 'Elsewhere', Area__c = 'Elsewhere') };
delete gone;
was.Multi__c = null;
update was;
for (String written : new List<String>{ 'Gone', 'Was', 'Elsewhere', 'Red;Gone', 'Red;Was', 'Red;Elsewhere', 'Red;A', 'Red;Never_Stored_520' }) {
    List<String> found = new List<String>();
    for (String operator : new List<String>{ 'INCLUDES', 'EXCLUDES' }) {
        String names = '';
        for (SObject r : Database.query('SELECT Name FROM Sb_FiltType__c WHERE Multi__c ' + operator + ' (:written) ORDER BY Name')) names += (String) r.get('Name');
        found.add(names);
    }
    System.debug('held before ' + written + ' in=' + found[0] + ' ex=' + found[1]);
}
