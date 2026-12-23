// The permission set row a group stands for (Type Group), and how it differs from an ordinary permission set.
PermissionSetGroup g = [SELECT Id FROM PermissionSetGroup WHERE DeveloperName = 'Sb_Group'];
List<PermissionSet> ps = [SELECT Id, Name, Label, Type, PermissionSetGroupId, IsOwnedByProfile, IsCustom FROM PermissionSet WHERE PermissionSetGroupId = :g.Id];
System.debug('rows ' + ps.size());
for (PermissionSet p : ps) System.debug(String.valueOf(p.Id).left(3) + ' | ' + p.Name + ' | ' + p.Label + ' | ' + p.Type + ' | ' + (p.PermissionSetGroupId == g.Id) + ' | ' + p.IsOwnedByProfile + ' | ' + p.IsCustom);
PermissionSet plain = [SELECT Name, Type, PermissionSetGroupId, IsOwnedByProfile FROM PermissionSet WHERE Name = 'Sb_Conformance'];
System.debug(plain.Type + ' | ' + plain.PermissionSetGroupId + ' | ' + plain.IsOwnedByProfile);
System.debug('type Group ' + ([SELECT COUNT() FROM PermissionSet WHERE Type = 'Group' AND Name = 'Sb_Group']));
System.debug('relationship ' + [SELECT PermissionSetGroup.DeveloperName FROM PermissionSet WHERE Name = 'Sb_Conformance'].PermissionSetGroup);
System.debug('relationship of group ' + [SELECT PermissionSetGroup.DeveloperName FROM PermissionSet WHERE PermissionSetGroupId = :g.Id].PermissionSetGroup.DeveloperName);
