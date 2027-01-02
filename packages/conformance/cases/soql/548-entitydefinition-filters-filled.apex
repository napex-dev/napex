// Conditions that name the objects of a query of EntityDefinition, and that compare the fields Napex fills, written and bound: each one's rows, or its refusal.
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
    'QualifiedApiName = \'Account\'',
    'QualifiedApiName = \'account\'',
    'QualifiedApiName = \'SB_OPEN__C\'',
    'QualifiedApiName = \'Sb_Nothing__c\'',
    'QualifiedApiName = \'Sb_Open\'',
    'QualifiedApiName = \'\'',
    'QualifiedApiName = null',
    'QualifiedApiName IN (\'Sb_Open__c\', \'Contact\', \'Account\', \'Nothing\', \'account\')',
    'QualifiedApiName IN ()',
    'QualifiedApiName = \'Account\' OR QualifiedApiName = \'Contact\'',
    'QualifiedApiName = \'Account\' AND (KeyPrefix = \'001\' OR KeyPrefix = \'003\')',
    'QualifiedApiName = \'Account\' AND QualifiedApiName = \'Contact\'',
    'DurableId = \'Account\'',
    'DurableId IN (\'Contact\', \'account\')',
    'DurableId = \'Sb_Open__c\'',
    'DurableId = \'001\'',
    'NamespacePrefix = null AND QualifiedApiName = \'Account\'',
    'NamespacePrefix = \'\' AND QualifiedApiName = \'Account\'',
    'NamespacePrefix != \'btcdev\' AND QualifiedApiName = \'Account\'',
    'Id = null AND QualifiedApiName = \'Account\'',
    'QualifiedApiName = \'AsyncResult__c\'',
    'QualifiedApiName = \'btcdev__AsyncResult__c\'',
    'QualifiedApiName = \'Sb_Open__Share\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND InternalSharingModel = \'Private\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND InternalSharingModel = \'ReadWrite\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND InternalSharingModel IN (\'Private\')',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND InternalSharingModel LIKE \'Priv%\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND ExternalSharingModel = \'Private\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND DeploymentStatus = \'Deployed\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND Label LIKE \'acc%\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND Label IN (\'account\', \'task\')',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND DeveloperName = \'sb_open\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND IsCustomSetting = false',
    'QualifiedApiName = \'Task\' AND InternalSharingModel = \'Private\'',
    'QualifiedApiName IN (\'Sb_Open__c\', \'Contact\', \'Account\') ORDER BY QualifiedApiName DESC',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Order\', \'OrderItem\', \'Order__c\', \'Account\') ORDER BY NamespacePrefix, QualifiedApiName',
    'DurableId IN (\'Account\', \'Contact\')',
    'DurableId IN (\'Contact\', \'Account\')',
    'DurableId IN (\'Task\', \'Account\', \'Lead\')'
}) attempt(c);
String open = 'Sb_Open__c';
Set<String> two = new Set<String>{ 'Contact', 'Account' };
List<String> none = new List<String>();
List<String> withNull = new List<String>{ null, 'Account' };
System.debug([SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName = :open].size());
System.debug([SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName IN :two].size());
System.debug([SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName IN :none].size());
System.debug([SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName IN :withNull].size());
String durable = [SELECT DurableId FROM EntityDefinition WHERE QualifiedApiName = :open].DurableId;
System.debug(durable.left(3) + ' ' + durable.length());
System.debug([SELECT QualifiedApiName FROM EntityDefinition WHERE DurableId = :durable].QualifiedApiName);
