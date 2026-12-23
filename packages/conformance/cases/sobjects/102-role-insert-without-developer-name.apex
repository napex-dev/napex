// A role inserted with only a Name: does the org fill DeveloperName, and what do the groups carry?
UserRole r = new UserRole(Name = 'Sb Role Plain Name');
try {
    insert r;
    System.debug('inserted ' + (r.Id != null));
    UserRole back = [SELECT Name, DeveloperName FROM UserRole WHERE Id = :r.Id];
    System.debug('role ' + back.Name + ' | ' + (back.DeveloperName != null) + ' | ' + back.DeveloperName);
    for (Group g : [SELECT Type, Name, DeveloperName FROM Group WHERE RelatedId = :r.Id ORDER BY Type]) {
        System.debug(g.Type + ' name=' + g.Name + ' dev=' + g.DeveloperName + ' sameAsRole=' + (g.DeveloperName == back.DeveloperName));
    }
    delete r;
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
