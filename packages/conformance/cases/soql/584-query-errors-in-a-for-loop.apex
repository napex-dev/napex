// Which errors of a query a catch clause sees when Database.query stands in a SOQL for loop: one query a transaction, as a refusal no catch sees ends its own (spec #418).
System.debug('0 record loop SELECT COUNT() FROM Account GROUP BY Industry');
try {
    for (SObject r : Database.query('SELECT COUNT() FROM Account GROUP BY Industry')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('1 record loop SELECT Total__c, COUNT(Id) n FROM Sb_Parent__c GROUP BY Total__c');
try {
    for (SObject r : Database.query('SELECT Total__c, COUNT(Id) n FROM Sb_Parent__c GROUP BY Total__c')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('2 record loop SELECT BigCount__c, COUNT(Id) n FROM Sb_Parent__c GROUP BY BigCount__c');
try {
    for (SObject r : Database.query('SELECT BigCount__c, COUNT(Id) n FROM Sb_Parent__c GROUP BY BigCount__c')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('3 record loop SELECT Description FROM Account GROUP BY Description');
try {
    for (SObject r : Database.query('SELECT Description FROM Account GROUP BY Description')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('4 record loop SELECT Multi__c FROM Sb_Hist__c GROUP BY Multi__c');
try {
    for (SObject r : Database.query('SELECT Multi__c FROM Sb_Hist__c GROUP BY Multi__c')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('5 record loop SELECT Money__c FROM Sb_Hist__c GROUP BY Money__c');
try {
    for (SObject r : Database.query('SELECT Money__c FROM Sb_Hist__c GROUP BY Money__c')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('6 record loop SELECT When__c FROM Sb_Hist__c GROUP BY When__c');
try {
    for (SObject r : Database.query('SELECT When__c FROM Sb_Hist__c GROUP BY When__c')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('7 record loop SELECT Id FROM Account ORDER BY Description');
try {
    for (SObject r : Database.query('SELECT Id FROM Account ORDER BY Description')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('8 record loop SELECT Id FROM Sb_Hist__c ORDER BY Multi__c');
try {
    for (SObject r : Database.query('SELECT Id FROM Sb_Hist__c ORDER BY Multi__c')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('9 record loop SELECT Id FROM Account WHERE COUNT(Id) > 1');
try {
    for (SObject r : Database.query('SELECT Id FROM Account WHERE COUNT(Id) > 1')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('10 record loop SELECT Id FROM Account ORDER BY COUNT(Id)');
try {
    for (SObject r : Database.query('SELECT Id FROM Account ORDER BY COUNT(Id)')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('11 record loop SELECT Industry, Name, COUNT(Id) FROM Account GROUP BY Industry');
try {
    for (SObject r : Database.query('SELECT Industry, Name, COUNT(Id) FROM Account GROUP BY Industry')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('12 record loop SELECT Account.Name, COUNT(Id) FROM Contact GROUP BY AccountId');
try {
    for (SObject r : Database.query('SELECT Account.Name, COUNT(Id) FROM Contact GROUP BY AccountId')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('13 record loop SELECT Industry, COUNT(Id) FROM Account GROUP BY Industry ORDER BY Name');
try {
    for (SObject r : Database.query('SELECT Industry, COUNT(Id) FROM Account GROUP BY Industry ORDER BY Name')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('14 record loop SELECT COUNT(Id) FROM Contact GROUP BY AccountId ORDER BY Account.Name');
try {
    for (SObject r : Database.query('SELECT COUNT(Id) FROM Contact GROUP BY AccountId ORDER BY Account.Name')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('15 record loop SELECT COUNT(Id) FROM Account GROUP BY Industry HAVING Name = \'x\'');
try {
    for (SObject r : Database.query('SELECT COUNT(Id) FROM Account GROUP BY Industry HAVING Name = \'x\'')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('16 record loop SELECT COUNT(Id) FROM Contact GROUP BY AccountId HAVING Account.Name = \'x\'');
try {
    for (SObject r : Database.query('SELECT COUNT(Id) FROM Contact GROUP BY AccountId HAVING Account.Name = \'x\'')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('17 record loop SELECT CALENDAR_MONTH(Date__c) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(Date__c), CALENDAR_MONTH(Date__c)');
try {
    for (SObject r : Database.query('SELECT CALENDAR_MONTH(Date__c) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(Date__c), CALENDAR_MONTH(Date__c)')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('18 record loop SELECT COUNT(Id) FROM Account GROUP BY Industry, Industry');
try {
    for (SObject r : Database.query('SELECT COUNT(Id) FROM Account GROUP BY Industry, Industry')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('19 record loop SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY HOUR_IN_DAY(Date__c)');
try {
    for (SObject r : Database.query('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY HOUR_IN_DAY(Date__c)')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('20 record loop SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(Amount__c)');
try {
    for (SObject r : Database.query('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(Amount__c)')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('21 record loop SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(HOUR_IN_DAY(When__c))');
try {
    for (SObject r : Database.query('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(HOUR_IN_DAY(When__c))')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('22 record loop SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(HOUR_IN_DAY(When__c)) = 1');
try {
    for (SObject r : Database.query('SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(HOUR_IN_DAY(When__c)) = 1')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('23 record loop SELECT Id FROM Sb_Hist__c WHERE convertTimezone(When__c) = null');
try {
    for (SObject r : Database.query('SELECT Id FROM Sb_Hist__c WHERE convertTimezone(When__c) = null')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('24 record loop SELECT CALENDAR_MONTH(HOUR_IN_DAY(When__c)) FROM Sb_Hist__c');
try {
    for (SObject r : Database.query('SELECT CALENDAR_MONTH(HOUR_IN_DAY(When__c)) FROM Sb_Hist__c')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('25 record loop SELECT toLabel(Phone) FROM Account');
try {
    for (SObject r : Database.query('SELECT toLabel(Phone) FROM Account')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('26 record loop SELECT Id FROM Account WHERE toLabel(Phone) = \'x\'');
try {
    for (SObject r : Database.query('SELECT Id FROM Account WHERE toLabel(Phone) = \'x\'')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('27 record loop SELECT CALENDAR_MONTH(Date__c) FROM Sb_Hist__c');
try {
    for (SObject r : Database.query('SELECT CALENDAR_MONTH(Date__c) FROM Sb_Hist__c')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('28 record loop SELECT Id FROM Sb_Hist__c ORDER BY CALENDAR_MONTH(Date__c)');
try {
    for (SObject r : Database.query('SELECT Id FROM Sb_Hist__c ORDER BY CALENDAR_MONTH(Date__c)')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('0 list loop');
try {
    for (List<SObject> rs : Database.query('SELECT COUNT() FROM Account GROUP BY Industry')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('7 list loop');
try {
    for (List<SObject> rs : Database.query('SELECT Id FROM Account ORDER BY Description')) {}
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('1 plain');
try {
    List<SObject> rows = Database.query('SELECT Total__c, COUNT(Id) n FROM Sb_Parent__c GROUP BY Total__c');
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
System.debug('26 plain');
try {
    List<SObject> rows = Database.query('SELECT toLabel(Phone) FROM Account');
    System.debug('ran');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
String text = 'SELECT Id FROM Account ORDER BY Description';
Integer n = 0;
System.debug('variable 0 ' + text);
try {
    for (SObject r : Database.query(text)) {
        n++;
        System.debug(r);
    }
    System.debug('ran ' + n);
} catch (QueryException e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
String text = 'SELECT Id FROM Contact ORDER BY Account.Description';
Integer n = 0;
System.debug('variable 1 ' + text);
try {
    for (SObject r : Database.query(text)) {
        n++;
        System.debug(r);
    }
    System.debug('ran ' + n);
} catch (QueryException e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
// next transaction
String text = 'SELECT Description, COUNT(Id) n FROM Account GROUP BY Description';
Integer n = 0;
System.debug('variable 2 ' + text);
try {
    for (SObject r : Database.query(text)) {
        n++;
        System.debug(r);
    }
    System.debug('ran ' + n);
} catch (QueryException e) {
    System.debug('caught ' + e.getTypeName() + ': ' + e.getMessage());
}
