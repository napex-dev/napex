// INCLUDES and EXCLUDES with bound values, in brackets, Database.query and queryWithBinds: which rows each filter finds.
List<Sb_FiltType__c> rows = new List<Sb_FiltType__c>();
for (String text : new List<String>{ 'Red', 'Red;Green', 'Blue;Dark Red', null, 'Red;Green;Blue', 'Green' }) {
    rows.add(new Sb_FiltType__c(Name = 'm' + (rows.size() + 1), Multi__c = text));
}
insert rows;
for (Sb_FiltType__c r : [SELECT Name, Multi__c FROM Sb_FiltType__c ORDER BY Name]) System.debug(r.Name + ' holds ' + r.Multi__c);

String say(List<Sb_FiltType__c> found) {
    List<String> names = new List<String>();
    for (Sb_FiltType__c r : found) names.add(r.Name);
    return String.join(names, ' ');
}

String one = 'Red';
String both = 'Red;Green';
String blue = 'Blue';
String nothing = null;
System.debug('brackets includes (:one) ' + say([SELECT Name FROM Sb_FiltType__c WHERE Multi__c INCLUDES (:one) ORDER BY Name]));
System.debug('brackets excludes (:one) ' + say([SELECT Name FROM Sb_FiltType__c WHERE Multi__c EXCLUDES (:one) ORDER BY Name]));
System.debug('brackets includes (:both) ' + say([SELECT Name FROM Sb_FiltType__c WHERE Multi__c INCLUDES (:both) ORDER BY Name]));
System.debug('brackets includes (:both, :blue) ' + say([SELECT Name FROM Sb_FiltType__c WHERE Multi__c INCLUDES (:both, :blue) ORDER BY Name]));
System.debug('brackets excludes (:both, \'Blue\') ' + say([SELECT Name FROM Sb_FiltType__c WHERE Multi__c EXCLUDES (:both, 'Blue') ORDER BY Name]));
System.debug('brackets includes (\'Red\', \'Blue\') ' + say([SELECT Name FROM Sb_FiltType__c WHERE Multi__c INCLUDES ('Red', 'Blue') ORDER BY Name]));
System.debug('brackets excludes (\'Green;Red\') ' + say([SELECT Name FROM Sb_FiltType__c WHERE Multi__c EXCLUDES ('Green;Red') ORDER BY Name]));
System.debug('brackets includes (:nothing) ' + say([SELECT Name FROM Sb_FiltType__c WHERE Multi__c INCLUDES (:nothing) ORDER BY Name]));

Map<String, Object> values = new Map<String, Object>{
    'string' => 'Red',
    'joined string' => 'Red;Green',
    'empty string' => '',
    'semicolon string' => ';',
    'null' => null,
    'list of one' => new List<String>{ 'Red' },
    'list of two' => new List<String>{ 'Red', 'Blue' },
    'list of joined' => new List<String>{ 'Red;Green', 'Blue' },
    'list other case' => new List<String>{ 'red;GREEN' },
    'set of two' => new Set<String>{ 'Red', 'Blue' },
    'empty list' => new List<String>(),
    'empty set' => new Set<String>(),
    'null list' => (List<String>) null,
    'list of null' => new List<String>{ null },
    'list of null and Red' => new List<String>{ null, 'Red' },
    'list of empty' => new List<String>{ '' },
    'list of empty and Red' => new List<String>{ '', 'Red' },
    'integer' => 1,
    'list of integers' => new List<Integer>{ 1 },
    'list of objects' => new List<Object>{ 'Red' }
};
for (String label : values.keySet()) {
    for (String operator : new List<String>{ 'INCLUDES', 'EXCLUDES' }) {
        for (String written : new List<String>{ ':v', '(:v)' }) {
            String asked = label + ' ' + operator + ' ' + written + ' -> ';
            try {
                System.debug(asked + say(Database.queryWithBinds('SELECT Name FROM Sb_FiltType__c WHERE Multi__c ' + operator + ' ' + written + ' ORDER BY Name', new Map<String, Object>{ 'v' => values.get(label) }, AccessLevel.USER_MODE)));
            } catch (Exception e) {
                System.debug(asked + e.getTypeName() + ': ' + e.getMessage());
            }
        }
    }
}

List<String> two = new List<String>{ 'Red;Green', 'Blue' };
List<String> none = new List<String>();
List<String> unset;
for (String query : new List<String>{ 'INCLUDES :two', 'EXCLUDES :two', 'INCLUDES (:two)', 'INCLUDES :none', 'EXCLUDES :none', 'INCLUDES :unset', 'EXCLUDES :unset', 'INCLUDES (:one, :blue)', 'INCLUDES (:two, \'Red\')', 'INCLUDES (:nothing, \'Red\')', 'EXCLUDES (:nothing)' }) {
    try {
        System.debug('query ' + query + ' -> ' + say(Database.query('SELECT Name FROM Sb_FiltType__c WHERE Multi__c ' + query + ' ORDER BY Name')));
    } catch (Exception e) {
        System.debug('query ' + query + ' -> ' + e.getTypeName() + ': ' + e.getMessage());
    }
}

Id recordId = [SELECT Id FROM Sb_FiltType__c WHERE Name = 'm1'].Id;
Object boxed = 'Red';
Set<String> pair = new Set<String>{ 'Red', 'Blue' };
Integer amount = 1;
System.debug('brackets includes (:recordId) ' + say([SELECT Name FROM Sb_FiltType__c WHERE Multi__c INCLUDES (:recordId) ORDER BY Name]));
System.debug('brackets excludes (:recordId) ' + say([SELECT Name FROM Sb_FiltType__c WHERE Multi__c EXCLUDES (:recordId) ORDER BY Name]));
for (String query : new List<String>{ 'INCLUDES (:recordId)', 'INCLUDES (:boxed)', 'INCLUDES (:pair)', 'INCLUDES (:amount)', 'INCLUDES (:unset)', 'INCLUDES (:none)', 'EXCLUDES (:two)', 'EXCLUDES (:nothing, \'Red\')', 'INCLUDES (\'Red\', :pair)', 'INCLUDES (:amount, \'Red\')', 'INCLUDES (:missing)', 'INCLUDES (\'\tRed\n\')', 'INCLUDES (\'Red\t;\nGreen\')' }) {
    try {
        System.debug('again ' + query + ' -> ' + say(Database.query('SELECT Name FROM Sb_FiltType__c WHERE Multi__c ' + query + ' ORDER BY Name')));
    } catch (Exception e) {
        System.debug('again ' + query + ' -> ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
for (String query : new List<String>{ 'Name = \'a\\;b\'', 'Name IN (\'a\\;b\')', 'Name LIKE \'a\\;b\'' }) {
    try {
        System.debug(query + ' -> ' + say(Database.query('SELECT Name FROM Sb_FiltType__c WHERE ' + query)));
    } catch (Exception e) {
        System.debug(query + ' -> ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
