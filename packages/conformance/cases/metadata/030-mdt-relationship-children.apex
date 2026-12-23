// A child subquery over a relationship between custom metadata types, filtered on the child's own field and on its parent's.
for (Sb_NpspGroup__mdt g : [
    SELECT DeveloperName, (SELECT DeveloperName, Group__c, Group__r.DeveloperName FROM Sb_NpspItems__r WHERE Off__c = false AND Group__r.Off__c = false ORDER BY DeveloperName)
    FROM Sb_NpspGroup__mdt
    ORDER BY DeveloperName
]) {
    System.debug(g.DeveloperName + ' ' + g.Sb_NpspItems__r.size());
    for (Sb_NpspItem__mdt i : g.Sb_NpspItems__r) System.debug(i.DeveloperName + ' ' + i.Group__r.DeveloperName + ' ' + (i.Group__c == g.Id));
}
Sb_NpspGroup__mdt open = [SELECT (SELECT DeveloperName FROM Sb_NpspItems__r ORDER BY DeveloperName) FROM Sb_NpspGroup__mdt WHERE DeveloperName = 'Sb_Open'];
System.debug(open.Sb_NpspItems__r.size());
System.debug(open.Sb_NpspItems__r[1].DeveloperName);
