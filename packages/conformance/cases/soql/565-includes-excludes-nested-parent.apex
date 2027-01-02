// INCLUDES and EXCLUDES on a parent's field nested in AND, OR and NOT, with unknown entries, and two parents up.
Sb_Prior__c red = new Sb_Prior__c(Name = 'p1', Multi__c = 'Red');
Sb_Prior__c empty = new Sb_Prior__c(Name = 'p2');
insert new List<Sb_Prior__c>{ red, empty };
insert new List<Sb_Prior__c>{
    new Sb_Prior__c(Name = 'c1', Kin__c = red.Id),
    new Sb_Prior__c(Name = 'c2', Kin__c = empty.Id),
    new Sb_Prior__c(Name = 'c3')
};

void ask(String condition) {
    try {
        List<String> names = new List<String>();
        for (SObject r : Database.query('SELECT Name FROM Sb_Prior__c WHERE ' + condition + ' ORDER BY Name')) names.add((String) r.get('Name'));
        System.debug(condition + ' -> ' + String.join(names, ' '));
    } catch (Exception e) {
        System.debug(condition + ' -> ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
for (String written : new List<String>{ '\'Red\'', '\'zzz\'', '\'zzz\', \'Red\'', '\'zzz\', \'\'', '\'zzz;Red\'' }) {
    for (String operator : new List<String>{ 'INCLUDES', 'EXCLUDES' }) {
        String condition = 'Kin__r.Multi__c ' + operator + ' (' + written + ')';
        ask(condition);
        ask('(NOT ' + condition + ')');
        ask(condition + ' OR Name = \'none\'');
        ask('(NOT ' + condition + ') OR Name = \'none\'');
    }
}
String p = 'Kin__r.Multi__c EXCLUDES (\'Red\')';
for (String condition : new List<String>{
    '(P AND Name != \'none\') OR Name = \'none\'',
    '(P OR Name = \'none\') AND Name != \'none\'',
    'Name != \'none\' AND (P OR Name = \'none\')',
    'P AND (Name = \'c3\' OR Name = \'p1\' OR Name = \'c2\')',
    'NOT ((NOT P) AND Name != \'none\')',
    'NOT ((NOT P) OR Name = \'none\')',
    '(NOT (NOT P))',
    'P AND Kin__r.Name != \'none\'',
    'P OR Kin__r.Name = \'none\'',
    'P AND P',
    'P OR P',
    '((P AND Name != \'none\') OR Name = \'none\') AND Name != \'none\''
}) {
    ask(condition.replace('P', p));
}
// next transaction
Map<String, Id> ids = new Map<String, Id>();
for (Sb_Prior__c r : [SELECT Name FROM Sb_Prior__c]) ids.put(r.Name, r.Id);
insert new List<Sb_Prior__c>{
    new Sb_Prior__c(Name = 'd1', Kin__c = ids.get('c1')),
    new Sb_Prior__c(Name = 'd2', Kin__c = ids.get('c2')),
    new Sb_Prior__c(Name = 'd3', Kin__c = ids.get('c3'))
};
String f = 'Kin__r.Kin__r.Multi__c ';
for (String condition : new List<String>{
    f + 'EXCLUDES (\'Red\')',
    f + 'EXCLUDES (\'\')',
    f + 'INCLUDES (\'\')',
    '(NOT ' + f + 'INCLUDES (\'Red\'))',
    '(NOT ' + f + 'EXCLUDES (\'Red\'))',
    f + 'EXCLUDES (\'Red\') OR Name = \'none\''
}) {
    try {
        List<String> names = new List<String>();
        for (SObject r : Database.query('SELECT Name FROM Sb_Prior__c WHERE ' + condition + ' ORDER BY Name')) names.add((String) r.get('Name'));
        System.debug(condition + ' -> ' + String.join(names, ' '));
    } catch (Exception e) {
        System.debug(condition + ' -> ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
