// The EntityDefinition rows of share, change event and history objects of custom objects, and their DurableIds.
String tail(String v) {
    if (v == null) return 'null';
    return v.startsWith('01I') ? '01I..[' + v.substring(Math.min(15, v.length())) + ']' : v;
}
String found(String durable) {
    List<String> names = new List<String>();
    for (EntityDefinition e : [SELECT QualifiedApiName FROM EntityDefinition WHERE DurableId = :durable]) names.add(e.QualifiedApiName);
    return names.size() + ' ' + String.join(names, ' ');
}
for (String n : new List<String>{ 'Sb_Private__ChangeEvent', 'Sb_Private__Share', 'Sb_Child__ChangeEvent', 'Sb_Hist__History', 'Sb_Hist__Share', 'Sb_Hist__ChangeEvent', 'Sb_Hier__ChangeEvent', 'Sb_OpenRead__Share', 'Sb_Open__ChangeEvent' }) {
    try {
        List<EntityDefinition> rows = [SELECT InternalSharingModel, ExternalSharingModel, DeploymentStatus, IsCustomSetting, Label, MasterLabel, PluralLabel, DeveloperName, NamespacePrefix, DurableId FROM EntityDefinition WHERE QualifiedApiName = :n];
        if (rows.isEmpty()) {
            System.debug(n + ' no row');
            continue;
        }
        EntityDefinition e = rows[0];
        System.debug(n + ' | ' + e.InternalSharingModel + ' | ' + e.ExternalSharingModel + ' | ' + e.DeploymentStatus + ' | ' + e.IsCustomSetting + ' | ' + e.Label + ' | ' + e.MasterLabel + ' | ' + e.PluralLabel + ' | ' + e.DeveloperName + ' | ' + e.NamespacePrefix + ' | ' + tail(e.DurableId));
        String parent = n.substringBeforeLast('__') + '__c';
        String parentId = [SELECT DurableId FROM EntityDefinition WHERE QualifiedApiName = :parent].DurableId;
        System.debug(n + ' starts with the parent id ' + (e.DurableId.left(15) == parentId.left(15)) + ', by id ' + found(e.DurableId) + ', by name ' + found(n));
    } catch (Exception x) {
        System.debug(n + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
