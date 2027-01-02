// The order of the rows of EntityDefinition for an IN on the name, with prefixes in common, repeated values and second conditions.
// The order of the rows of EntityDefinition with no ORDER BY, for equalities joined by OR, in three transactions.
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
    'QualifiedApiName IN (\'Sb_Open__c\', \'Sb_OpenRead__c\', \'Sb_Open__ChangeEvent\', \'Order\', \'OrderItem\', \'Organization\')',
    'QualifiedApiName IN (\'sb_open__c\', \'SB_OPENREAD__C\', \'Sbx\', \'account\', \'Account\', \'Nothing\')',
    'QualifiedApiName IN (\'lead\', \'Task\', \'Account\') AND DurableId IN (\'task\', \'Lead\', \'account\')',
    'DurableId IN (\'task\', \'Lead\', \'account\') AND QualifiedApiName IN (\'lead\', \'Task\', \'Account\')',
    'QualifiedApiName IN (\'lead\', \'Task\', \'Account\') AND DeveloperName IN (\'Task\', \'Account\', \'Lead\')',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND InternalSharingModel != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND ExternalSharingModel != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND ExternalSharingModel != \'Private\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND NamespacePrefix != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND MasterLabel != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND PluralLabel != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND DeveloperName != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND KeyPrefix != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND DurableId != \'x\''
}) attempt(c);
