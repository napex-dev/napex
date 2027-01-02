// The order of the rows of EntityDefinition with no ORDER BY, for rows named by QualifiedApiName or DurableId, written and bound.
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
    'QualifiedApiName = \'Task\' OR QualifiedApiName = \'account\' OR QualifiedApiName = \'Lead\'',
    'DurableId = \'lead\' OR DurableId = \'Account\' OR DurableId = \'Contact\'',
    'QualifiedApiName IN (\'Case\', \'Lead\', \'Campaign\', \'Account\') AND KeyPrefix IN (\'701\', \'00Q\', \'001\', \'500\')',
    'KeyPrefix IN (\'701\', \'00Q\', \'001\', \'500\') AND QualifiedApiName IN (\'Case\', \'Lead\', \'Campaign\', \'Account\')',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND DeploymentStatus != \'Deployed\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND IsCustomSetting = false',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND Label != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\')',
    'QualifiedApiName IN (\'lead\', \'contact\', \'Account\') LIMIT 2',
    'QualifiedApiName IN (\'Sb_Open__c\', \'Sb_OpenRead__c\', \'Sb_Open__ChangeEvent\', \'Order\', \'OrderItem\', \'Organization\')',
    'QualifiedApiName IN (\'sb_open__c\', \'SB_OPENREAD__C\', \'Sbx\', \'account\', \'Account\', \'Nothing\')',
    'QualifiedApiName IN (\'lead\', \'Task\', \'Account\') AND DurableId IN (\'task\', \'Lead\', \'account\')',
    'DurableId IN (\'task\', \'Lead\', \'account\') AND QualifiedApiName IN (\'lead\', \'Task\', \'Account\')',
    'QualifiedApiName IN (\'lead\', \'Task\', \'Account\') AND DeveloperName IN (\'Task\', \'Account\', \'Lead\')',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND NamespacePrefix != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND MasterLabel != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND PluralLabel != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND DeveloperName != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND KeyPrefix != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND DurableId != \'x\''
}) attempt(c);
List<String> named = new List<String>{ 'task', 'Lead', 'contact', 'Account' };
Set<String> nameSet = new Set<String>{ 'task', 'Lead', 'contact', 'Account' };
String shown(List<EntityDefinition> rows) {
    List<String> out = new List<String>();
    for (EntityDefinition e : rows) out.add(e.QualifiedApiName);
    return String.join(out, ' ');
}
System.debug('list ' + shown([SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName IN :named]));
System.debug('set ' + shown([SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName IN :nameSet]));
