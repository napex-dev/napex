// Conditions that name the objects of a query of EntityDefinition, written and bound: each one's rows, or its refusal.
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
    'IsCustomizable = false AND QualifiedApiName IN (\'Account\', \'ApexClass\')',
    'PublisherId = \'<local>\' AND QualifiedApiName = \'Sb_Open__c\'',
    'PublisherId = \'System\' AND QualifiedApiName = \'Account\'',
    'Publisher.Name = \'<local>\' AND QualifiedApiName = \'Sb_Open__c\'',
    'Id = null AND QualifiedApiName = \'Account\'',
    'QualifiedApiName = \'AsyncResult__c\'',
    'QualifiedApiName = \'btcdev__AsyncResult__c\'',
    'QualifiedApiName = \'Sb_Open__Share\''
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
