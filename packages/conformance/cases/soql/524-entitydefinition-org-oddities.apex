// Answers of a query of EntityDefinition that follow no rule found: escapes, the order of unordered rows, LIMIT 0, OFFSET, a field no condition passes, and no condition at all.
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
    'QualifiedApiName = \'Account\' OFFSET 5'
}) attempt(c);
for (EntityDefinition e : [SELECT QualifiedApiName FROM EntityDefinition LIMIT 3]) System.debug(e.QualifiedApiName);
for (EntityDefinition e : [SELECT QualifiedApiName FROM EntityDefinition ORDER BY QualifiedApiName LIMIT 5]) System.debug(e.QualifiedApiName);
EntityDefinition a = [SELECT QualifiedApiName, (SELECT QualifiedApiName FROM Fields WHERE QualifiedApiName = 'Name') FROM EntityDefinition WHERE QualifiedApiName = 'Account'];
System.debug(a.Fields.size());
