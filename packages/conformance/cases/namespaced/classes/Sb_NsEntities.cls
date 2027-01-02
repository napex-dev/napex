public class Sb_NsEntities {
    public static void show() {
        for (String c : new List<String>{
            'NamespacePrefix = \'maxm\'', 'NamespacePrefix = \'MAXM\'', 'QualifiedApiName = \'maxm__Sb_Ns__c\'', 'QualifiedApiName = \'Sb_Ns__c\'', 'QualifiedApiName = \'maxm__sb_ns__c\'',
            'QualifiedApiName IN (\'Sb_Ns__c\', \'maxm__Sb_Ns__c\')', 'QualifiedApiName LIKE \'Sb%\'', 'QualifiedApiName LIKE \'maxm%\'', 'DeveloperName = \'Sb_Ns\'', 'DeveloperName = \'maxm__Sb_Ns\'',
            'DeveloperName = \'Sb_Ns__ChangeEvent\'', 'DeveloperName = \'maxm__Sb_Ns__ChangeEvent\'', 'Label = \'Sb Ns\'', 'KeyPrefix LIKE \'a0%\''
        }) attempt(c);
        List<EntityDefinition> all = [SELECT QualifiedApiName, NamespacePrefix FROM EntityDefinition WHERE IsCustomSetting = FALSE AND IsCustomizable = TRUE AND IsApexTriggerable = TRUE WITH USER_MODE];
        List<String> own = new List<String>();
        for (EntityDefinition e : all) if (e.QualifiedApiName.contains('__')) own.add(e.QualifiedApiName + ' ' + e.NamespacePrefix);
        System.debug('dlrs custom ' + own);
        Map<String, Schema.SObjectType> describe = Schema.getGlobalDescribe();
        System.debug('describe ' + describe.containsKey('sb_ns__c') + ' ' + describe.containsKey('maxm__sb_ns__c') + ' ' + Sb_Ns__c.SObjectType.getDescribe().getName());
    }
    static void attempt(String condition) {
        try {
            List<EntityDefinition> rows = Database.query('SELECT QualifiedApiName, DeveloperName, NamespacePrefix, MasterLabel, PluralLabel, DurableId, KeyPrefix, InternalSharingModel, ExternalSharingModel, DeploymentStatus, PublisherId, IsCustomSetting, IsCustomizable, IsApexTriggerable, IsTriggerable, IsQueryable, IsSearchable, IsIdEnabled, IsFeedEnabled, IsEverCreatable, IsEverUpdatable, IsEverDeletable FROM EntityDefinition WHERE ' + condition);
            System.debug(condition + ' => ' + rows.size());
            for (EntityDefinition e : rows) {
                String d = e.DurableId.startsWith('01I') ? '01I..' + e.DurableId.substring(15) + ' ' + e.DurableId.length() : e.DurableId;
                System.debug('  ' + e.QualifiedApiName + ' | ' + e.DeveloperName + ' | ' + e.NamespacePrefix + ' | ' + e.MasterLabel + ' | ' + e.PluralLabel + ' | ' + d + ' | ' + (e.KeyPrefix == null ? null : e.KeyPrefix.length()) + ' | ' + e.InternalSharingModel + ' | ' + e.ExternalSharingModel + ' | ' + e.DeploymentStatus + ' | ' + e.PublisherId + ' | ' + e.IsCustomSetting + e.IsCustomizable + e.IsApexTriggerable + e.IsTriggerable + e.IsQueryable + e.IsSearchable + e.IsIdEnabled + e.IsFeedEnabled + e.IsEverCreatable + e.IsEverUpdatable + e.IsEverDeletable);
            }
        } catch (Exception x) {
            System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
        }
    }
}
