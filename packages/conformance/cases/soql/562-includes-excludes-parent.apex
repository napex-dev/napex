// INCLUDES and EXCLUDES on a parent's field and in child subqueries and semi-joins, also where there is no parent.
Sb_Prior__c red = new Sb_Prior__c(Name = 'p1', Multi__c = 'Red');
Sb_Prior__c empty = new Sb_Prior__c(Name = 'p2');
insert new List<Sb_Prior__c>{ red, empty };
insert new List<Sb_Prior__c>{
    new Sb_Prior__c(Name = 'c1', Kin__c = red.Id),
    new Sb_Prior__c(Name = 'c2', Kin__c = empty.Id),
    new Sb_Prior__c(Name = 'c3')
};

String say(List<Sb_Prior__c> found) {
    List<String> names = new List<String>();
    for (Sb_Prior__c r : found) names.add(r.Name);
    return String.join(names, ' ');
}

for (String condition : new List<String>{ 'Kin__r.Multi__c INCLUDES (\'Red\')', 'Kin__r.Multi__c EXCLUDES (\'Red\')', 'Kin__r.Multi__c INCLUDES (\'\')', 'Kin__r.Multi__c EXCLUDES (\'\')', 'Kin__r.Multi__c EXCLUDES (\'\', \'Red\')', '(NOT Kin__r.Multi__c INCLUDES (\'Red\'))', '(NOT Kin__r.Multi__c EXCLUDES (\'Red\'))', 'Kin__r.Multi__c = null', 'Kin__r.Multi__c != \'Red\'', 'Kin__r.Name != \'zzz\'', 'Kin__r.Multi__c EXCLUDES (\'Red\') AND Name != \'zzz\'', 'Name != \'zzz\' AND (NOT Kin__r.Multi__c INCLUDES (\'Red\'))', '(NOT Kin__r.Multi__c INCLUDES (\'\'))', '(NOT Kin__r.Multi__c EXCLUDES (\'\'))' }) {
    try {
        System.debug(condition + ' -> ' + say(Database.query('SELECT Name FROM Sb_Prior__c WHERE ' + condition + ' ORDER BY Name')));
    } catch (Exception e) {
        System.debug(condition + ' -> ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
for (Sb_Prior__c p : [SELECT Name, (SELECT Name FROM Sb_Priors__r WHERE Multi__c EXCLUDES ('Red') ORDER BY Name) FROM Sb_Prior__c WHERE Multi__c INCLUDES ('Red')]) {
    System.debug('children of ' + p.Name + ' excluding Red ' + say(p.Sb_Priors__r));
}
System.debug('count excluding Red ' + [SELECT COUNT() FROM Sb_Prior__c WHERE Multi__c EXCLUDES ('Red')]);
