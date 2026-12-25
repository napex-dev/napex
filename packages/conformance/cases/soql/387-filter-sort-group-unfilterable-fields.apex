// WHERE, ORDER BY, GROUP BY and aggregates on fields a describe says cannot be filtered, sorted or grouped. A refusal that cannot be caught ends its own script only.
try {
    System.debug('SELECT Id FROM Account WHERE Description = \'a\' -> ' + Database.query('SELECT Id FROM Account WHERE Description = \'a\'').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Id FROM Account WHERE Description != null -> ' + Database.query('SELECT Id FROM Account WHERE Description != null').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Id FROM Account WHERE Description LIKE \'a%\' -> ' + Database.query('SELECT Id FROM Account WHERE Description LIKE \'a%\'').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Id FROM Account WHERE Description IN (\'a\') -> ' + Database.query('SELECT Id FROM Account WHERE Description IN (\'a\')').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Id FROM Account ORDER BY Description -> ' + Database.query('SELECT Id FROM Account ORDER BY Description').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Description FROM Account GROUP BY Description -> ' + Database.query('SELECT Description FROM Account GROUP BY Description').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT COUNT(Description) c FROM Account -> ' + Database.query('SELECT COUNT(Description) c FROM Account').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT COUNT_DISTINCT(Description) c FROM Account -> ' + Database.query('SELECT COUNT_DISTINCT(Description) c FROM Account').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT MIN(Description) c FROM Account -> ' + Database.query('SELECT MIN(Description) c FROM Account').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Id FROM Contact WHERE Account.Description = \'a\' -> ' + Database.query('SELECT Id FROM Contact WHERE Account.Description = \'a\'').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Id FROM Contact ORDER BY Account.Description -> ' + Database.query('SELECT Id FROM Contact ORDER BY Account.Description').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Id, (SELECT Id FROM Contacts WHERE Description = \'a\') FROM Account -> ' + Database.query('SELECT Id, (SELECT Id FROM Contacts WHERE Description = \'a\') FROM Account').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Id FROM Account WHERE Id = null AND Description = \'a\' -> ' + Database.query('SELECT Id FROM Account WHERE Id = null AND Description = \'a\'').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Id FROM Account WHERE BillingAddress = null -> ' + Database.query('SELECT Id FROM Account WHERE BillingAddress = null').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Id FROM Account ORDER BY BillingAddress -> ' + Database.query('SELECT Id FROM Account ORDER BY BillingAddress').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT BillingAddress FROM Account GROUP BY BillingAddress -> ' + Database.query('SELECT BillingAddress FROM Account GROUP BY BillingAddress').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Id FROM Attachment WHERE Body = null -> ' + Database.query('SELECT Id FROM Attachment WHERE Body = null').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Id FROM Attachment ORDER BY Body -> ' + Database.query('SELECT Id FROM Attachment ORDER BY Body').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Id FROM Sb_Hist__c WHERE Long__c = \'a\' -> ' + Database.query('SELECT Id FROM Sb_Hist__c WHERE Long__c = \'a\'').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Id FROM Sb_Hist__c WHERE Area__c = \'a\' ORDER BY Area__c -> ' + Database.query('SELECT Id FROM Sb_Hist__c WHERE Area__c = \'a\' ORDER BY Area__c').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Id FROM Sb_Hist__c WHERE Multi__c = \'a\' -> ' + Database.query('SELECT Id FROM Sb_Hist__c WHERE Multi__c = \'a\'').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Id FROM Sb_Hist__c ORDER BY Multi__c -> ' + Database.query('SELECT Id FROM Sb_Hist__c ORDER BY Multi__c').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Multi__c FROM Sb_Hist__c GROUP BY Multi__c -> ' + Database.query('SELECT Multi__c FROM Sb_Hist__c GROUP BY Multi__c').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT COUNT_DISTINCT(Multi__c) c FROM Sb_Hist__c -> ' + Database.query('SELECT COUNT_DISTINCT(Multi__c) c FROM Sb_Hist__c').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Amount__c FROM Sb_Hist__c GROUP BY Amount__c -> ' + Database.query('SELECT Amount__c FROM Sb_Hist__c GROUP BY Amount__c').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Money__c FROM Sb_Hist__c GROUP BY Money__c -> ' + Database.query('SELECT Money__c FROM Sb_Hist__c GROUP BY Money__c').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT Rate__c FROM Sb_Hist__c GROUP BY Rate__c -> ' + Database.query('SELECT Rate__c FROM Sb_Hist__c GROUP BY Rate__c').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT When__c FROM Sb_Hist__c GROUP BY When__c -> ' + Database.query('SELECT When__c FROM Sb_Hist__c GROUP BY When__c').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT COUNT_DISTINCT(Amount__c) c FROM Sb_Hist__c -> ' + Database.query('SELECT COUNT_DISTINCT(Amount__c) c FROM Sb_Hist__c').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT COUNT_DISTINCT(When__c) c FROM Sb_Hist__c -> ' + Database.query('SELECT COUNT_DISTINCT(When__c) c FROM Sb_Hist__c').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT CreatedDate FROM Account GROUP BY CreatedDate -> ' + Database.query('SELECT CreatedDate FROM Account GROUP BY CreatedDate').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT AnnualRevenue FROM Account GROUP BY AnnualRevenue -> ' + Database.query('SELECT AnnualRevenue FROM Account GROUP BY AnnualRevenue').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
// next transaction
try {
    System.debug('SELECT NumberOfEmployees FROM Account GROUP BY NumberOfEmployees -> ' + Database.query('SELECT NumberOfEmployees FROM Account GROUP BY NumberOfEmployees').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
}
