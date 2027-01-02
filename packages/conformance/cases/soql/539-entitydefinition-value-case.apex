// Whether =, !=, IN and NOT IN on the text fields of EntityDefinition heed case, beside a condition on the name, and a null in a list.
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
    'QualifiedApiName IN (\'Account\', \'Lead\') AND DeveloperName = \'lead\'',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND DeveloperName != \'lead\'',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND DeveloperName IN (\'lead\', \'x\')',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND DeveloperName NOT IN (\'lead\', \'x\')',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND Label = \'lead\'',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND Label != \'lead\'',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND Label IN (\'lead\', \'x\')',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND Label NOT IN (\'lead\', \'x\')',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND MasterLabel = \'lead\'',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND MasterLabel != \'lead\'',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND MasterLabel IN (\'lead\', \'x\')',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND MasterLabel NOT IN (\'lead\', \'x\')',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND PluralLabel = \'leads\'',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND PluralLabel != \'leads\'',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND PluralLabel IN (\'leads\', \'x\')',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND PluralLabel NOT IN (\'leads\', \'x\')',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND KeyPrefix = \'00q\'',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND KeyPrefix != \'00q\'',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND KeyPrefix IN (\'00q\', \'x\')',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND KeyPrefix NOT IN (\'00q\', \'x\')',
    'QualifiedApiName IN (\'Account\', \'btcdev__AsyncResult__c\') AND NamespacePrefix = \'BTCDEV\'',
    'QualifiedApiName IN (\'Account\', \'btcdev__AsyncResult__c\') AND NamespacePrefix != \'BTCDEV\'',
    'QualifiedApiName IN (\'Account\', \'btcdev__AsyncResult__c\') AND NamespacePrefix IN (\'BTCDEV\', \'x\')',
    'QualifiedApiName IN (\'Account\', \'btcdev__AsyncResult__c\') AND NamespacePrefix NOT IN (\'BTCDEV\', \'x\')',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND DurableId = \'lead\'',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND DurableId != \'lead\'',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND DurableId IN (\'lead\', \'x\')',
    'QualifiedApiName IN (\'Account\', \'Lead\') AND DurableId NOT IN (\'lead\', \'x\')',
    'QualifiedApiName != \'account\' AND DeveloperName = \'Account\'',
    'QualifiedApiName NOT IN (\'account\') AND DeveloperName = \'Account\'',
    'QualifiedApiName NOT IN (\'ACCOUNT\', \'x\') AND DeveloperName IN (\'Account\', \'Lead\') ORDER BY QualifiedApiName',
    'DeveloperName IN (\'Lead\', null)',
    'DeveloperName IN (null)',
    'NamespacePrefix IN (\'btcdev\', null) AND QualifiedApiName IN (\'Account\', \'btcdev__AsyncResult__c\')',
    'NamespacePrefix IN (null) AND QualifiedApiName IN (\'Account\', \'btcdev__AsyncResult__c\')',
    'NamespacePrefix NOT IN (\'btcdev\', null) AND QualifiedApiName IN (\'Account\', \'btcdev__AsyncResult__c\')',
    'DeveloperName NOT IN (\'Lead\', null) AND QualifiedApiName IN (\'Account\', \'Lead\')'
}) attempt(c);
