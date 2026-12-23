List<Sb_Setting__mdt> rows = [SELECT DeveloperName, Count__c FROM Sb_Setting__mdt ORDER BY DeveloperName];
System.debug(rows.size());
for (Sb_Setting__mdt r : rows) {
    System.debug(r.DeveloperName + ' ' + r.Count__c);
}
