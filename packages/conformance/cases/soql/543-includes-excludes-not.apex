// NOT over INCLUDES and EXCLUDES, alone, doubled and around AND and OR, with null and other fields.
List<Sb_FiltType__c> rows = new List<Sb_FiltType__c>();
for (String text : new List<String>{ 'Red', 'Red;Green', 'Green', null, 'Blue', null }) {
    rows.add(new Sb_FiltType__c(Name = 'm' + (rows.size() + 1), Multi__c = text));
}
insert rows;
for (Sb_FiltType__c r : [SELECT Name, Multi__c FROM Sb_FiltType__c ORDER BY Name]) System.debug(r.Name + ' holds ' + r.Multi__c);

String say(List<Sb_FiltType__c> found) {
    List<String> names = new List<String>();
    for (Sb_FiltType__c r : found) names.add(r.Name);
    return String.join(names, ' ');
}

List<String> conditions = new List<String>();
for (String written : new List<String>{ '(\'\')', '(\'\', \'Red\')', '(\'Red\')', '(\'Red;Green\')', '(\'Red\', \'Blue\')', '(\'Red\', \'Green\')', '(\'\', \';\')', '(\'\', \'Red\', \'Blue\')', '(\'Red\', \'\')', '(\'Red;Green\', \'Blue\')' }) {
    for (String operator : new List<String>{ 'INCLUDES', 'EXCLUDES' }) {
        String c = 'Multi__c ' + operator + ' ' + written;
        conditions.add(c);
        conditions.add('(NOT ' + c + ')');
        conditions.add('(NOT (NOT ' + c + '))');
    }
}
conditions.addAll(new List<String>{
    'NOT (Multi__c INCLUDES (\'Red\') OR Name = \'m6\')',
    'NOT (Multi__c EXCLUDES (\'Red\') OR Name = \'m1\')',
    'NOT (Multi__c EXCLUDES (\'Red\') AND Name != \'zzz\')',
    'NOT (Multi__c INCLUDES (\'Red\') AND Name != \'zzz\')',
    'NOT ((NOT Multi__c INCLUDES (\'Red\')) AND Name != \'zzz\')',
    'NOT ((NOT Multi__c EXCLUDES (\'Red\')) AND Name != \'zzz\')',
    '(NOT Multi__c INCLUDES (\'Red\')) OR Name = \'zzz\'',
    '(NOT Multi__c INCLUDES (\'Red\')) AND Name != \'zzz\'',
    'Multi__c EXCLUDES (\'Red\') OR Name = \'zzz\''
});
for (String condition : conditions) {
    try {
        System.debug(condition + ' -> ' + say(Database.query('SELECT Name FROM Sb_FiltType__c WHERE ' + condition + ' ORDER BY Name')));
    } catch (Exception e) {
        System.debug(condition + ' -> ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
System.debug('brackets not includes ' + say([SELECT Name FROM Sb_FiltType__c WHERE (NOT Multi__c INCLUDES ('Red')) ORDER BY Name]));
System.debug('brackets not excludes ' + say([SELECT Name FROM Sb_FiltType__c WHERE (NOT Multi__c EXCLUDES ('Red')) ORDER BY Name]));
System.debug('brackets not not includes ' + say([SELECT Name FROM Sb_FiltType__c WHERE (NOT (NOT Multi__c INCLUDES ('Red'))) ORDER BY Name]));
System.debug('brackets not not excludes ' + say([SELECT Name FROM Sb_FiltType__c WHERE (NOT (NOT Multi__c EXCLUDES ('Red'))) ORDER BY Name]));
System.debug('brackets not (includes or name) ' + say([SELECT Name FROM Sb_FiltType__c WHERE (NOT (Multi__c INCLUDES ('Red') OR Name = 'm6')) ORDER BY Name]));
System.debug('brackets not (excludes and name) ' + say([SELECT Name FROM Sb_FiltType__c WHERE (NOT (Multi__c EXCLUDES ('Red') AND Name != 'zzz')) ORDER BY Name]));
