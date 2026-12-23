// Renaming a role: do its groups follow (DeveloperName, Name)? The Ids stay.
UserRole r = new UserRole(Name = 'Sb Role Before', DeveloperName = 'Sb_Role_Before');
insert r;
try {
    Map<Id, Group> before = new Map<Id, Group>([SELECT Id, Name, DeveloperName, Type FROM Group WHERE RelatedId = :r.Id]);
    System.debug('before ' + before.size());
    r.Name = 'Sb Role After';
    r.DeveloperName = 'Sb_Role_After';
    update r;
    List<Group> after = [SELECT Id, Name, DeveloperName, Type FROM Group WHERE RelatedId = :r.Id ORDER BY Type];
    System.debug('after ' + after.size());
    for (Group g : after) {
        System.debug(g.Type + ' sameId=' + before.containsKey(g.Id) + ' name=' + g.Name + ' dev=' + g.DeveloperName);
    }
    System.debug('old developer name ' + [SELECT COUNT() FROM Group WHERE DeveloperName = 'Sb_Role_Before']);
    System.debug('new developer name ' + [SELECT COUNT() FROM Group WHERE DeveloperName = 'Sb_Role_After']);
} finally {
    delete r;
}
