// INCLUDES and EXCLUDES with written values, in Database.query: which rows each filter finds.
List<Sb_FiltType__c> rows = new List<Sb_FiltType__c>();
for (String text : new List<String>{ 'Red', 'Red;Green', 'Blue;Dark Red', null, 'Red;Green;Blue', 'Reddish;x y', 'Green', 'Dark Red;Red', 'Red;Red' }) {
    rows.add(new Sb_FiltType__c(Name = 'm' + (rows.size() + 1), Multi__c = text));
}
insert rows;
for (Sb_FiltType__c r : [SELECT Name, Multi__c FROM Sb_FiltType__c ORDER BY Name]) System.debug(r.Name + ' holds ' + r.Multi__c);

List<String> conditions = new List<String>();
for (String written : new List<String>{
    '(\'Red\')', '(\'Green\')', '(\'Red\', \'Blue\')', '(\'Red;Green\')', '(\'Green;Red\')', '(\'Red;Green\', \'Blue\')', '(\'Red;Blue\', \'Green;Blue\')',
    '(\'red\')', '(\'RED;green\')', '(\'dark red\')', '(\'Dark\')', '(\'ed\')', '(\'Re%\')', '(\'_ed\')', '(\'Reddish\')', '(\'x y\')', '(\'zzz\')', '(\'zzz\', \'Red\')', '(\'zzz;Red\')',
    '(\'Red;\')', '(\';Red\')', '(\'Red;;Green\')', '(\';\')', '(\';;\')', '(\'\')', '(\' \')', '(\' Red ; Green \')', '(\'Red \')', '(\' Red\')', '(\'Red;Red\')', '(\'Red,Green\')', '(\'Red\\;Green\')',
    '(\'\', \'Red\')', '(\';\', \'Red\')', '(null)', '(null, \'Red\')', '(\'Red\', \'Red\')', '(\'Red;null\')', '(\'null\')',
    '()', '\'Red\'', '\'Red;Green\'', 'null', '(1)', '(true)', '(\'Red\', 1)', '(TODAY)', '((\'Red\'))', '(SELECT Multi__c FROM Sb_FiltType__c)'
}) {
    conditions.add('Multi__c INCLUDES ' + written);
    conditions.add('Multi__c EXCLUDES ' + written);
}
conditions.addAll(new List<String>{
    'multi__c includes (\'Red\')',
    '(NOT Multi__c INCLUDES (\'Red\'))',
    '(NOT Multi__c EXCLUDES (\'Red\'))',
    'Multi__c INCLUDES (\'Red\') AND Multi__c INCLUDES (\'Green\')',
    'Multi__c INCLUDES (\'Red\') AND Multi__c EXCLUDES (\'Green\')',
    'Multi__c INCLUDES (\'Blue\') OR Multi__c = null',
    'Name INCLUDES (\'m1\')',
    'Pick__c INCLUDES (\'Red\')'
});
for (String condition : conditions) {
    try {
        List<String> found = new List<String>();
        for (Sb_FiltType__c r : Database.query('SELECT Name FROM Sb_FiltType__c WHERE ' + condition + ' ORDER BY Name')) found.add(r.Name);
        System.debug(condition + ' -> ' + String.join(found, ' '));
    } catch (Exception e) {
        System.debug(condition + ' -> ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
