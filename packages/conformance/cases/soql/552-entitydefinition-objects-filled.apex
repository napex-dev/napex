// The fields Napex fills of the EntityDefinition rows of standard, custom, setting, metadata type, event, share, history and packaged objects.
String mask(String v) {
    if (v == null) return 'null';
    if (v.startsWith('01I')) return '01I..' + v.length();
    return v;
}
List<String> names = new List<String>{ 'Account', 'AccountContactRole', 'AccountHistory', 'AccountShare', 'ActivityHistory', 'ApexClass', 'Asset', 'Campaign', 'CampaignMember', 'Case', 'Contact', 'ContentDocument', 'ContentVersion', 'Contract', 'EmailMessage', 'EntityDefinition', 'Event', 'Group', 'Lead', 'Name', 'Opportunity', 'OpportunityLineItem', 'Order', 'OrderItem', 'Organization', 'Pricebook2', 'Product2', 'Profile', 'RecordType', 'Solution', 'Task', 'User', 'AccountChangeEvent',
    'Sb_Open__c', 'Sb_Open__Share', 'Sb_OpenRead__c', 'Sb_Private__c', 'Sb_Private__Share', 'Sb_Readonly__c', 'Sb_Child__c', 'Sb_Hist__c', 'Sb_Hist__History', 'Sb_Hier__c', 'Sb_List__c', 'Sb_Entity__mdt', 'Sb_Event__e', 'btcdev__QueueableJobSetting__mdt' };
List<EntityDefinition> rows = [SELECT QualifiedApiName, DeveloperName, NamespacePrefix, MasterLabel, Label, PluralLabel, DurableId, InternalSharingModel, ExternalSharingModel, DeploymentStatus, IsCustomSetting FROM EntityDefinition WHERE QualifiedApiName IN :names];
System.debug(rows.size());
List<String> plain = new List<String>();
for (String n : names) if (!n.contains('__')) plain.add(n);
Map<String, String> prefixes = new Map<String, String>();
for (EntityDefinition e : [SELECT QualifiedApiName, KeyPrefix FROM EntityDefinition WHERE QualifiedApiName IN :plain]) prefixes.put(e.QualifiedApiName, e.KeyPrefix);
List<String> lines = new List<String>();
for (EntityDefinition e : rows) {
    String prefix = e.QualifiedApiName.contains('__') ? '-' : prefixes.get(e.QualifiedApiName);
    lines.add(e.QualifiedApiName + ' | ' + e.DeveloperName + ' | ' + e.NamespacePrefix + ' | ' + e.MasterLabel + ' | ' + e.Label + ' | ' + e.PluralLabel + ' | ' + mask(e.DurableId) + ' | ' + prefix + ' | ' + e.InternalSharingModel + ' | ' + e.ExternalSharingModel + ' | ' + e.DeploymentStatus + ' | ' + e.IsCustomSetting);
}
lines.sort();
for (String line : lines) System.debug(line);
Set<String> found = new Set<String>();
for (EntityDefinition e : rows) found.add(e.QualifiedApiName);
for (String n : names) if (!found.contains(n)) System.debug('missing ' + n);
