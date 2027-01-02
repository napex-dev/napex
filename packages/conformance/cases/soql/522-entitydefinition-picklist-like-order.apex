// Conditions on the sharing models and booleans of named EntityDefinition rows, and the order of the rows.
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
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND InternalSharingModel = \'Private\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND InternalSharingModel = \'ReadWrite\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND InternalSharingModel IN (\'Private\')',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND InternalSharingModel LIKE \'Priv%\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND ExternalSharingModel = \'Private\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND DeploymentStatus = \'Deployed\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND Label LIKE \'acc%\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND Label IN (\'account\', \'task\')',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND DeveloperName = \'sb_open\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND IsFeedEnabled = true',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND IsFeedEnabled = false',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND IsCustomSetting = false',
    'QualifiedApiName = \'Task\' AND InternalSharingModel = \'Private\'',
    'QualifiedApiName IN (\'Sb_Open__c\', \'Contact\', \'Account\') ORDER BY QualifiedApiName DESC',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Order\', \'OrderItem\', \'Order__c\', \'Account\') ORDER BY NamespacePrefix, QualifiedApiName',
    'DurableId IN (\'Account\', \'Contact\')',
    'DurableId IN (\'Contact\', \'Account\')',
    'DurableId IN (\'Task\', \'Account\', \'Lead\')'
}) attempt(c);
