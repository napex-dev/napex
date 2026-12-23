// A collection bound to `=` and `!=`: the platform compares the field with the collection (a Set or a List of Strings).
insert new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'Ecb A'), new Sb_Parent__c(Name = 'Ecb B'), new Sb_Parent__c(Name = 'Ecb C') };
Set<String> two = new Set<String>{ 'Ecb A', 'Ecb B' };
Set<String> one = new Set<String>{ 'Ecb C' };
List<String> aList = new List<String>{ 'Ecb A', 'Ecb C' };
Map<String, Integer> byName = new Map<String, Integer>{ 'Ecb B' => 1, 'Ecb C' => 2 };
try {
    System.debug('set of two ' + [SELECT Name FROM Sb_Parent__c WHERE Name = :two AND Name LIKE 'Ecb%' ORDER BY Name]);
} catch (Exception e) { System.debug('set of two: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    System.debug('set of one ' + [SELECT Name FROM Sb_Parent__c WHERE Name = :one AND Name LIKE 'Ecb%' ORDER BY Name]);
} catch (Exception e) { System.debug('set of one: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    System.debug('list ' + [SELECT Name FROM Sb_Parent__c WHERE Name = :aList AND Name LIKE 'Ecb%' ORDER BY Name]);
} catch (Exception e) { System.debug('list: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    System.debug('key set ' + [SELECT Name FROM Sb_Parent__c WHERE Name = :byName.keySet() AND Name LIKE 'Ecb%' ORDER BY Name]);
} catch (Exception e) { System.debug('key set: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    System.debug('empty set ' + [SELECT Name FROM Sb_Parent__c WHERE Name = :new Set<String>() AND Name LIKE 'Ecb%' ORDER BY Name]);
} catch (Exception e) { System.debug('empty set: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    System.debug('not equal ' + [SELECT Name FROM Sb_Parent__c WHERE Name != :two AND Name LIKE 'Ecb%' ORDER BY Name]);
} catch (Exception e) { System.debug('not equal: ' + e.getTypeName() + ': ' + e.getMessage()); }
