// The order of the rows of EntityDefinition with no ORDER BY, for one IN, in three transactions.
void attempt(String condition) {
    try {
        List<String> names = new List<String>();
        for (EntityDefinition e : Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE ' + condition)) names.add(e.QualifiedApiName);
        System.debug(condition + ' => ' + names.size() + ' ' + String.join(names, ' '));
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
for (String c : new List<String>{
    'QualifiedApiName IN (\'lead\', \'Account\', \'contact\')',
    'QualifiedApiName IN (\'Task\', \'account\', \'Lead\')',
    'QualifiedApiName IN (\'contact\', \'Lead\', \'ACCOUNT\')',
    'QualifiedApiName IN (\'task\', \'btcdev__AsyncResult__c\', \'Sb_Open__c\', \'sb_hier__c\', \'Account\')',
    'DurableId IN (\'lead\', \'Account\', \'contact\')',
    'DurableId IN (\'Task\', \'account\', \'Lead\')',
    'DurableId IN (\'contact\', \'Lead\', \'ACCOUNT\')',
    'DurableId IN (\'task\', \'btcdev__AsyncResult__c\', \'Sb_Open__c\', \'sb_hier__c\', \'Account\')',
    'KeyPrefix IN (\'500\', \'001\', \'00Q\', \'701\')',
    'KeyPrefix IN (\'701\', \'00Q\', \'001\', \'500\')',
    'Label IN (\'Price Book\', \'Product\', \'Order Product\', \'Opportunity Product\', \'Account\')',
    'Label IN (\'product\', \'price book\', \'Account\')',
    'DeveloperName IN (\'Task\', \'Sb_Open\', \'Account\', \'Sb_Hier\', \'contact\')',
    'MasterLabel IN (\'Task\', \'account\', \'Lead\')',
    'PluralLabel IN (\'Tasks\', \'accounts\', \'Leads\')'
}) attempt(c);
// next transaction
void attempt(String condition) {
    try {
        List<String> names = new List<String>();
        for (EntityDefinition e : Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE ' + condition)) names.add(e.QualifiedApiName);
        System.debug(condition + ' => ' + names.size() + ' ' + String.join(names, ' '));
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
for (String c : new List<String>{
    'QualifiedApiName IN (\'lead\', \'Account\', \'contact\')',
    'QualifiedApiName IN (\'Task\', \'account\', \'Lead\')',
    'QualifiedApiName IN (\'contact\', \'Lead\', \'ACCOUNT\')',
    'QualifiedApiName IN (\'task\', \'btcdev__AsyncResult__c\', \'Sb_Open__c\', \'sb_hier__c\', \'Account\')',
    'DurableId IN (\'lead\', \'Account\', \'contact\')',
    'DurableId IN (\'Task\', \'account\', \'Lead\')',
    'DurableId IN (\'contact\', \'Lead\', \'ACCOUNT\')',
    'DurableId IN (\'task\', \'btcdev__AsyncResult__c\', \'Sb_Open__c\', \'sb_hier__c\', \'Account\')',
    'KeyPrefix IN (\'500\', \'001\', \'00Q\', \'701\')',
    'KeyPrefix IN (\'701\', \'00Q\', \'001\', \'500\')',
    'Label IN (\'Price Book\', \'Product\', \'Order Product\', \'Opportunity Product\', \'Account\')',
    'Label IN (\'product\', \'price book\', \'Account\')',
    'DeveloperName IN (\'Task\', \'Sb_Open\', \'Account\', \'Sb_Hier\', \'contact\')',
    'MasterLabel IN (\'Task\', \'account\', \'Lead\')',
    'PluralLabel IN (\'Tasks\', \'accounts\', \'Leads\')'
}) attempt(c);
// next transaction
void attempt(String condition) {
    try {
        List<String> names = new List<String>();
        for (EntityDefinition e : Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE ' + condition)) names.add(e.QualifiedApiName);
        System.debug(condition + ' => ' + names.size() + ' ' + String.join(names, ' '));
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
for (String c : new List<String>{
    'QualifiedApiName IN (\'lead\', \'Account\', \'contact\')',
    'QualifiedApiName IN (\'Task\', \'account\', \'Lead\')',
    'QualifiedApiName IN (\'contact\', \'Lead\', \'ACCOUNT\')',
    'QualifiedApiName IN (\'task\', \'btcdev__AsyncResult__c\', \'Sb_Open__c\', \'sb_hier__c\', \'Account\')',
    'DurableId IN (\'lead\', \'Account\', \'contact\')',
    'DurableId IN (\'Task\', \'account\', \'Lead\')',
    'DurableId IN (\'contact\', \'Lead\', \'ACCOUNT\')',
    'DurableId IN (\'task\', \'btcdev__AsyncResult__c\', \'Sb_Open__c\', \'sb_hier__c\', \'Account\')',
    'KeyPrefix IN (\'500\', \'001\', \'00Q\', \'701\')',
    'KeyPrefix IN (\'701\', \'00Q\', \'001\', \'500\')',
    'Label IN (\'Price Book\', \'Product\', \'Order Product\', \'Opportunity Product\', \'Account\')',
    'Label IN (\'product\', \'price book\', \'Account\')',
    'DeveloperName IN (\'Task\', \'Sb_Open\', \'Account\', \'Sb_Hier\', \'contact\')',
    'MasterLabel IN (\'Task\', \'account\', \'Lead\')',
    'PluralLabel IN (\'Tasks\', \'accounts\', \'Leads\')'
}) attempt(c);
