// Queries of EntityDefinition that search every object of the org: patterns, ranges, labels, prefixes, derived objects, and the objects the global describe leaves out.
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
    'QualifiedApiName LIKE \'Sb_Open%\'',
    'QualifiedApiName LIKE \'sb_open__c\'',
    'QualifiedApiName LIKE \'SB_OPEN%\'',
    'QualifiedApiName LIKE \'%pen__c\'',
    'DeveloperName LIKE \'sb_open%\'',
    'QualifiedApiName LIKE \'Nothing%\'',
    'QualifiedApiName LIKE \'Sb_Open%\' ORDER BY QualifiedApiName',
    'QualifiedApiName LIKE \'Sb_Open%\' ORDER BY DeveloperName',
    'QualifiedApiName != \'Account\' AND DeveloperName = \'Sb_Open\'',
    'QualifiedApiName NOT IN (\'Account\') AND DeveloperName IN (\'Sb_Open\', \'Account\')',
    'QualifiedApiName > \'Sb_Open\' AND QualifiedApiName < \'Sb_Open__d\'',
    '(NOT QualifiedApiName LIKE \'Sb%\') AND DeveloperName = \'Account\'',
    'DeveloperName = \'Sb_Open\'',
    'DeveloperName = \'Account\'',
    'DeveloperName = \'AsyncResult\'',
    'DeveloperName IN (\'Task\', \'Account\', \'Lead\')',
    'Label = \'Sb Open\'',
    'Label IN (\'Task\', \'Account\', \'Lead\')',
    'MasterLabel = \'Account\'',
    'PluralLabel = \'Accounts\'',
    'KeyPrefix = \'001\'',
    'KeyPrefix IN (\'00Q\', \'001\', \'003\')',
    'NamespacePrefix = \'btcdev\' ORDER BY QualifiedApiName',
    'NamespacePrefix = \'btcdev\' ORDER BY QualifiedApiName DESC',
    'IsCustomSetting = true AND QualifiedApiName LIKE \'Sb_H%\'',
    'IsCustomSetting = true AND DeveloperName LIKE \'Sb_%\'',
    'InternalSharingModel = \'Private\' AND DeveloperName = \'Sb_Private\'',
    'QualifiedApiName IN (\'Sb_Private__ChangeEvent\', \'Sb_Private__History\', \'Sb_Private__Feed\', \'Sb_Hier__Share\', \'Sb_Hier__ChangeEvent\', \'Sb_List__ChangeEvent\', \'Sb_Child__Share\', \'Sb_Child__ChangeEvent\', \'Sb_Hist__Share\', \'Sb_Hist__ChangeEvent\', \'Sb_Entity__ChangeEvent\', \'Sb_Readonly__Share\', \'Sb_Event__ChangeEvent\', \'Sb_Open__Feed\')'
}) attempt(c);
for (EntityDefinition e : [SELECT QualifiedApiName, DeveloperName, NamespacePrefix, DurableId, KeyPrefix, Label, PluralLabel, InternalSharingModel, ExternalSharingModel FROM EntityDefinition WHERE QualifiedApiName IN ('btcdev__AsyncResult__c', 'Sb_Open__ChangeEvent', 'Sb_OpenRead__Share')]) {
    System.debug(e.QualifiedApiName + ' | ' + e.DeveloperName + ' | ' + e.NamespacePrefix + ' | ' + e.DurableId.left(3) + e.DurableId.length() + ' | ' + e.KeyPrefix?.length() + ' | ' + e.Label + ' | ' + e.PluralLabel + ' | ' + e.InternalSharingModel + ' | ' + e.ExternalSharingModel);
}
Set<String> listed = new Set<String>();
for (Schema.SObjectType t : Schema.getGlobalDescribe().values()) listed.add(String.valueOf(t));
List<String> unlisted = new List<String>();
for (EntityDefinition e : [SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName LIKE 'A%' ORDER BY QualifiedApiName]) {
    if (!e.QualifiedApiName.contains('__') && !listed.contains(e.QualifiedApiName)) unlisted.add(e.QualifiedApiName);
}
System.debug(unlisted.size());
System.debug(String.join(unlisted, ' '));
