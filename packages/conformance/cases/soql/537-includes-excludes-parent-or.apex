// EXCLUDES on a parent's field under OR, where there is no parent.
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

for (String condition : new List<String>{ 'Kin__r.Multi__c EXCLUDES (\'Red\') OR Name = \'zzz\'', 'Name = \'zzz\' OR (NOT Kin__r.Multi__c INCLUDES (\'Red\'))' }) {
    System.debug(condition + ' -> ' + say(Database.query('SELECT Name FROM Sb_Prior__c WHERE ' + condition + ' ORDER BY Name')));
}
