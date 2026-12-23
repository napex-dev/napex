// Assigning a permission set group to a user: the assignment row, its permission set, and the refusals.
String suffix = String.valueOf(Datetime.now().getTime());
Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator'];
User u = new User(
    LastName = 'SbGroupUser', Alias = 'sbgu', Email = 'sbgroupuser@example.com',
    Username = 'sbgroupuser.' + suffix + '@example.com.sbx', ProfileId = p.Id,
    TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US'
);
insert u;
try {
    PermissionSetGroup g = [SELECT Id, DeveloperName FROM PermissionSetGroup WHERE DeveloperName = 'Sb_Group'];
    PermissionSet groupSet = [SELECT Id FROM PermissionSet WHERE PermissionSetGroupId = :g.Id];
    PermissionSet plain = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_Conformance'];

    PermissionSetAssignment a = new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetGroupId = g.Id);
    insert a;
    System.debug('inserted ' + String.valueOf(a.Id).left(3));
    PermissionSetAssignment back = [SELECT AssigneeId, PermissionSetId, PermissionSetGroupId, IsActive, PermissionSet.Type, PermissionSetGroup.DeveloperName FROM PermissionSetAssignment WHERE Id = :a.Id];
    System.debug('assignee ' + (back.AssigneeId == u.Id));
    System.debug('permission set is the group\'s ' + (back.PermissionSetId == groupSet.Id));
    System.debug('group ' + (back.PermissionSetGroupId == g.Id) + ' ' + back.PermissionSetGroup.DeveloperName);
    System.debug('type ' + back.PermissionSet.Type + ' active ' + back.IsActive);
    System.debug('by group ' + [SELECT COUNT() FROM PermissionSetAssignment WHERE AssigneeId = :u.Id AND PermissionSetGroupId = :g.Id]);
    System.debug('by group name ' + [SELECT COUNT() FROM PermissionSetAssignment WHERE AssigneeId = :u.Id AND PermissionSetGroup.DeveloperName = 'Sb_Group']);
    System.debug('all of the user ' + [SELECT COUNT() FROM PermissionSetAssignment WHERE AssigneeId = :u.Id]);

    try {
        insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetGroupId = g.Id);
        System.debug('twice ok');
    } catch (Exception e) {
        System.debug('twice ' + e.getTypeName() + ': ' + e.getMessage());
    }
    try {
        insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = plain.Id, PermissionSetGroupId = g.Id);
        System.debug('both ok');
    } catch (Exception e) {
        System.debug('both ' + e.getTypeName() + ': ' + e.getMessage());
    }
    try {
        insert new PermissionSetAssignment(AssigneeId = u.Id);
        System.debug('neither ok');
    } catch (Exception e) {
        System.debug('neither ' + e.getTypeName() + ': ' + e.getMessage());
    }
    // the same permission set directly, beside the group that holds it
    try {
        insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = plain.Id);
        System.debug('direct beside group ok');
    } catch (Exception e) {
        System.debug('direct beside group ' + e.getTypeName() + ': ' + e.getMessage());
    }
    try {
        insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = groupSet.Id);
        System.debug('group permission set directly ok');
    } catch (Exception e) {
        System.debug('group permission set directly ' + e.getTypeName() + ': ' + e.getMessage());
    }
    System.debug('all of the user after ' + [SELECT COUNT() FROM PermissionSetAssignment WHERE AssigneeId = :u.Id]);
    delete [SELECT Id FROM PermissionSetAssignment WHERE AssigneeId = :u.Id AND PermissionSet.IsOwnedByProfile = false];
    System.debug('after delete ' + [SELECT COUNT() FROM PermissionSetAssignment WHERE AssigneeId = :u.Id AND PermissionSetGroupId = :g.Id]);
} finally {
    u.IsActive = false;
    update u;
}
