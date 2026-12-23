// A custom metadata record whose source leaves a field out, and one that writes it nil: getInstance, SOQL and a filter.
for (String name : new List<String>{ 'Sb_Left', 'Sb_Nil' }) {
    Sb_NpspFill__mdt r = Sb_NpspFill__mdt.getInstance(name);
    System.debug(r.Off__c);
    System.debug(r.On__c);
    System.debug(r.Word__c);
    System.debug(r.Many__c);
    System.debug(r.Kind__c);
}
for (Sb_NpspFill__mdt r : [SELECT DeveloperName, Off__c, On__c, Word__c FROM Sb_NpspFill__mdt ORDER BY DeveloperName]) System.debug(r.DeveloperName + ' ' + r.Off__c + ' ' + r.On__c + ' ' + r.Word__c);
System.debug([SELECT DeveloperName FROM Sb_NpspFill__mdt WHERE Off__c = false].size());
System.debug([SELECT DeveloperName FROM Sb_NpspFill__mdt WHERE On__c = true].size());
