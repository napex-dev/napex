// A deployed permission set group is a row, with its components and the permission set it stands for.
PermissionSetGroup g = [SELECT Id, DeveloperName, MasterLabel, NamespacePrefix, Status, Description, HasActivationRequired, IsDeleted FROM PermissionSetGroup WHERE DeveloperName = 'Sb_Group'];
System.debug(String.valueOf(g.Id).left(3) + ' | ' + g.DeveloperName + ' | ' + g.MasterLabel + ' | ' + g.NamespacePrefix + ' | ' + g.Status + ' | ' + g.HasActivationRequired + ' | ' + g.IsDeleted);
System.debug('description ' + g.Description);
System.debug('by variable ' + [SELECT COUNT() FROM PermissionSetGroup WHERE DeveloperName = :g.DeveloperName]);
System.debug('unknown ' + [SELECT COUNT() FROM PermissionSetGroup WHERE DeveloperName = 'Sb_No_Such_Group']);
System.debug('null ' + [SELECT COUNT() FROM PermissionSetGroup WHERE DeveloperName = null]);
try {
    Id missing = [SELECT Id FROM PermissionSetGroup WHERE DeveloperName = 'Sb_No_Such_Group' LIMIT 1].Id;
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
List<PermissionSetGroupComponent> parts = [SELECT PermissionSetId, PermissionSet.Name, PermissionSetGroupId, PermissionSetGroup.DeveloperName FROM PermissionSetGroupComponent WHERE PermissionSetGroup.DeveloperName = 'Sb_Group' ORDER BY PermissionSet.Name];
System.debug('components ' + parts.size());
for (PermissionSetGroupComponent c : parts) System.debug(c.PermissionSet.Name + ' | ' + c.PermissionSetGroup.DeveloperName + ' | ' + (c.PermissionSetGroupId == g.Id));
Id conformanceId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_Conformance'].Id;
System.debug('in group ' + [SELECT COUNT() FROM PermissionSetGroupComponent WHERE PermissionSetId = :conformanceId AND PermissionSetGroup.DeveloperName = 'Sb_Group']);
System.debug('in other group ' + [SELECT COUNT() FROM PermissionSetGroupComponent WHERE PermissionSetId = :conformanceId AND PermissionSetGroup.DeveloperName = 'Sb_No_Such_Group']);
