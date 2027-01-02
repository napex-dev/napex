// Answers of a query of EntityDefinition that follow no rule found: escapes, the order of rows named otherwise than by name, LIMIT 0, OFFSET, FOR VIEW, and fields no recording explains.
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
    'QualifiedApiName LIKE \'sb\\_open\\_\\_c\'',
    'QualifiedApiName LIKE \'Sb\\_Open\\_\\_c\'',
    'QualifiedApiName LIKE \'Sb\\_Open%\'',
    'QualifiedApiName LIKE \'Account%\'',
    'QualifiedApiName LIKE \'Account%\' LIMIT 3',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND InternalSharingModel != \'Private\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND DeploymentStatus != \'Deployed\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND NamespacePrefix != \'btcdev\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND Label != \'Account\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND IsCustomSetting != true',
    'QualifiedApiName = \'Account\' AND HelpSettingPageName = null',
    'QualifiedApiName = \'Account\' AND HelpSettingPageName != null',
    'QualifiedApiName = \'Account\' AND HelpSettingPageName = \'zzz\'',
    'QualifiedApiName IN (\'Sb_Open__c\', \'Contact\', \'Account\') LIMIT 0',
    'QualifiedApiName IN (\'Sb_Open__c\', \'Contact\', \'Account\') LIMIT 2 OFFSET 1',
    'QualifiedApiName IN (\'Sb_Open__c\', \'Contact\', \'Account\') OFFSET 0',
    'QualifiedApiName = \'Account\' LIMIT 0',
    'QualifiedApiName = \'Account\' OFFSET 5',
    'KeyPrefix IN (\'500\', \'001\', \'00Q\', \'701\')',
    'Label IN (\'Price Book\', \'Product\', \'Order Product\', \'Opportunity Product\', \'Account\')',
    'DeveloperName IN (\'Task\', \'Sb_Open\', \'Account\', \'Sb_Hier\', \'contact\')',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') OFFSET 0',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND InternalSharingModel != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND ExternalSharingModel != \'x\'',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') AND ExternalSharingModel != \'Private\'',
    'QualifiedApiName LIKE \'Sb_Open%\'',
    'QualifiedApiName LIKE \'Sb_Open%\' ORDER BY DeveloperName',
    'QualifiedApiName > \'Sb_Open\' AND QualifiedApiName < \'Sb_Open__d\'',
    'QualifiedApiName IN (\'Sb_Open__c\', \'Contact\', \'Account\') FOR VIEW',
    'IsCustomizable = false AND QualifiedApiName IN (\'Account\', \'ApexClass\')',
    'PublisherId = \'<local>\' AND QualifiedApiName = \'Sb_Open__c\'',
    'PublisherId = \'System\' AND QualifiedApiName = \'Account\'',
    'Publisher.Name = \'<local>\' AND QualifiedApiName = \'Sb_Open__c\'',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND IsFeedEnabled = true',
    'QualifiedApiName IN (\'Account\', \'Task\', \'Sb_Private__c\', \'Sb_Open__c\') AND IsFeedEnabled = false',
    'QualifiedApiName IN (\'Sb_Open__c\', \'Contact\', \'Account\') ORDER BY Label DESC, DeveloperName',
    'NamespacePrefix = \'btcdev\' ORDER BY QualifiedApiName',
    'NamespacePrefix = \'btcdev\' ORDER BY QualifiedApiName DESC',
    'QualifiedApiName IN (\'Sb_Open__c\', \'Contact\', \'Account\', \'Pricebook2\', \'OrderItem\') ORDER BY Label',
    'QualifiedApiName IN (\'Sb_Open__c\', \'Contact\', \'Account\', \'Pricebook2\', \'OrderItem\') ORDER BY Label DESC',
    'QualifiedApiName IN (\'Sb_Open__c\', \'Contact\', \'Account\', \'Pricebook2\', \'OrderItem\') ORDER BY Label DESC, QualifiedApiName',
    'QualifiedApiName IN (\'Sb_Open__c\', \'Contact\', \'Account\', \'Pricebook2\', \'OrderItem\') ORDER BY Label, QualifiedApiName DESC',
    'QualifiedApiName IN (\'Sb_Open__c\', \'Contact\', \'Account\', \'Pricebook2\', \'OrderItem\') ORDER BY Label DESC, MasterLabel',
    'QualifiedApiName IN (\'Sb_Open__c\', \'Contact\', \'Account\', \'Pricebook2\', \'OrderItem\') ORDER BY MasterLabel DESC, Label',
    'QualifiedApiName IN (\'Sb_Open__c\', \'Contact\', \'Account\', \'Pricebook2\', \'OrderItem\') ORDER BY QualifiedApiName DESC, Label',
    'QualifiedApiName IN (\'Sb_Open__c\', \'Contact\', \'Account\', \'Pricebook2\', \'OrderItem\') ORDER BY DeveloperName DESC'
}) attempt(c);
for (EntityDefinition e : [SELECT QualifiedApiName, DeveloperName, NamespacePrefix, DurableId, Label, PluralLabel, InternalSharingModel, ExternalSharingModel FROM EntityDefinition WHERE QualifiedApiName = 'btcdev__AsyncResult__c']) {
    System.debug(e.QualifiedApiName + ' | ' + e.DeveloperName + ' | ' + e.NamespacePrefix + ' | ' + e.DurableId.left(3) + e.DurableId.length() + ' | ' + ' | ' + e.Label + ' | ' + e.PluralLabel + ' | ' + e.InternalSharingModel + ' | ' + e.ExternalSharingModel);
}
for (EntityDefinition e : [SELECT QualifiedApiName FROM EntityDefinition LIMIT 3]) System.debug(e.QualifiedApiName);
for (EntityDefinition e : [SELECT QualifiedApiName FROM EntityDefinition ORDER BY QualifiedApiName LIMIT 5]) System.debug(e.QualifiedApiName);
EntityDefinition a = [SELECT QualifiedApiName, (SELECT QualifiedApiName FROM Fields WHERE QualifiedApiName = 'Name') FROM EntityDefinition WHERE QualifiedApiName = 'Account'];
System.debug(a.Fields.size());
for (String soql : new List<String>{
    'SELECT QualifiedApiName, Publisher.Name FROM EntityDefinition WHERE QualifiedApiName = \'Account\'',
    'SELECT FIELDS(STANDARD) FROM EntityDefinition WHERE QualifiedApiName = \'Account\' LIMIT 10'
}) {
    try {
        List<EntityDefinition> rows = Database.query(soql);
        System.debug(soql + ' => ' + rows.size() + ' ' + JSON.serialize(rows));
    } catch (Exception x) {
        System.debug(soql + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
