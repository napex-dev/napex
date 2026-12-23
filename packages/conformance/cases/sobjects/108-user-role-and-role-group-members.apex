// A user's role versus the role group: users are not GroupMember rows of the role group, and a query by role finds them.
UserRole r = new UserRole(Name = 'Sb Role Holder', DeveloperName = 'Sb_Role_Holder');
insert r;
Id roleGroupId = [SELECT Id FROM Group WHERE RelatedId = :r.Id AND Type = 'Role' LIMIT 1].Id;
Id subGroupId = [SELECT Id FROM Group WHERE RelatedId = :r.Id AND Type = 'RoleAndSubordinates' LIMIT 1].Id;
User me = [SELECT Id, UserRoleId FROM User WHERE Id = :UserInfo.getUserId()];
Id oldRole = me.UserRoleId;
try {
    me.UserRoleId = r.Id;
    update me;
    System.debug('users with role ' + [SELECT COUNT() FROM User WHERE UserRoleId = :r.Id]);
    System.debug('role group members ' + [SELECT COUNT() FROM GroupMember WHERE GroupId = :roleGroupId]);
    System.debug('sub group members ' + [SELECT COUNT() FROM GroupMember WHERE GroupId = :subGroupId]);
    System.debug('role of me ' + [SELECT UserRole.DeveloperName FROM User WHERE Id = :UserInfo.getUserId()].UserRole.DeveloperName);
    System.debug('users by role group ' + [SELECT COUNT() FROM User WHERE UserRoleId IN (SELECT RelatedId FROM Group WHERE Id = :roleGroupId AND Type = 'Role')]);
} finally {
    me.UserRoleId = oldRole;
    update me;
    delete r;
}
