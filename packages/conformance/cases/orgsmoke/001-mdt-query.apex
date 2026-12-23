for (Sb_Setting__mdt s : [SELECT DeveloperName, Count__c, Note__c FROM Sb_Setting__mdt ORDER BY DeveloperName]) {
    System.debug(s.DeveloperName + ':' + s.Count__c + ':' + s.Note__c);
}
