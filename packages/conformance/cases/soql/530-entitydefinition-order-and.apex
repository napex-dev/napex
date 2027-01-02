// The order of the rows of EntityDefinition with no ORDER BY, for an IN beside a second condition, in three transactions.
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
    'KeyPrefix IN (\'701\', \'00Q\', \'001\', \'500\') AND IsCustomSetting = false',
    'KeyPrefix IN (\'701\', \'00Q\', \'001\', \'500\') AND Label != \'x\'',
    'QualifiedApiName IN (\'Case\', \'Lead\', \'Campaign\', \'Account\') AND KeyPrefix IN (\'701\', \'00Q\', \'001\', \'500\')',
    'KeyPrefix IN (\'701\', \'00Q\', \'001\', \'500\') AND QualifiedApiName IN (\'Case\', \'Lead\', \'Campaign\', \'Account\')',
    'DeveloperName IN (\'Case\', \'Lead\', \'Campaign\', \'Account\') AND Label IN (\'Lead\', \'Case\', \'Account\', \'Campaign\')',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND InternalSharingModel != \'Private\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND DeploymentStatus != \'Deployed\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND IsCustomSetting = false',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND Label != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\')'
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
    'KeyPrefix IN (\'701\', \'00Q\', \'001\', \'500\') AND IsCustomSetting = false',
    'KeyPrefix IN (\'701\', \'00Q\', \'001\', \'500\') AND Label != \'x\'',
    'QualifiedApiName IN (\'Case\', \'Lead\', \'Campaign\', \'Account\') AND KeyPrefix IN (\'701\', \'00Q\', \'001\', \'500\')',
    'KeyPrefix IN (\'701\', \'00Q\', \'001\', \'500\') AND QualifiedApiName IN (\'Case\', \'Lead\', \'Campaign\', \'Account\')',
    'DeveloperName IN (\'Case\', \'Lead\', \'Campaign\', \'Account\') AND Label IN (\'Lead\', \'Case\', \'Account\', \'Campaign\')',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND InternalSharingModel != \'Private\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND DeploymentStatus != \'Deployed\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND IsCustomSetting = false',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND Label != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\')'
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
    'KeyPrefix IN (\'701\', \'00Q\', \'001\', \'500\') AND IsCustomSetting = false',
    'KeyPrefix IN (\'701\', \'00Q\', \'001\', \'500\') AND Label != \'x\'',
    'QualifiedApiName IN (\'Case\', \'Lead\', \'Campaign\', \'Account\') AND KeyPrefix IN (\'701\', \'00Q\', \'001\', \'500\')',
    'KeyPrefix IN (\'701\', \'00Q\', \'001\', \'500\') AND QualifiedApiName IN (\'Case\', \'Lead\', \'Campaign\', \'Account\')',
    'DeveloperName IN (\'Case\', \'Lead\', \'Campaign\', \'Account\') AND Label IN (\'Lead\', \'Case\', \'Account\', \'Campaign\')',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND InternalSharingModel != \'Private\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND DeploymentStatus != \'Deployed\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND IsCustomSetting = false',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND Label != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\')'
}) attempt(c);
