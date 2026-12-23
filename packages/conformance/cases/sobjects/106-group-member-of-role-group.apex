// A GroupMember whose member is a role group: the shapes a role-membership lookup uses.
UserRole r = new UserRole(Name = 'Sb Role Member', DeveloperName = 'Sb_Role_Member');
insert r;
Group regular = new Group(Name = 'Sb Regular Group', DeveloperName = 'Sb_Regular_Group', Type = 'Regular');
insert regular;
try {
    Id roleGroupId = [SELECT Id FROM Group WHERE RelatedId = :r.Id AND Type = 'Role' LIMIT 1].Id;
    Id subGroupId = [SELECT Id FROM Group WHERE RelatedId = :r.Id AND Type = 'RoleAndSubordinates' LIMIT 1].Id;
    List<GroupMember> made = new List<GroupMember>{
        new GroupMember(GroupId = regular.Id, UserOrGroupId = roleGroupId),
        new GroupMember(GroupId = regular.Id, UserOrGroupId = subGroupId)
    };
    insert made;
    System.debug('ids ' + (made[0].Id != null) + ' ' + String.valueOf(made[0].Id).left(3));
    Set<Id> groupIds = new Set<Id>();
    for (GroupMember gm : [SELECT UserOrGroupId, Group.DeveloperName, Group.Type FROM GroupMember WHERE Group.DeveloperName = 'Sb_Regular_Group' AND Group.Type = 'Regular' ORDER BY UserOrGroupId]) {
        System.debug('member isGroup=' + (gm.UserOrGroupId.getSObjectType() == Group.SObjectType) + ' isUser=' + (gm.UserOrGroupId.getSObjectType() == User.SObjectType) + ' ' + gm.Group.Type);
        groupIds.add(gm.UserOrGroupId);
    }
    System.debug('members ' + groupIds.size());
    // the second hop: role groups to roles
    List<Group> hop = [SELECT RelatedId, Type FROM Group WHERE Id IN :groupIds AND Type = 'Role'];
    System.debug('hop ' + hop.size() + ' ' + (hop.isEmpty() ? null : (hop[0].RelatedId == r.Id)));
    System.debug('by member ' + [SELECT COUNT() FROM GroupMember WHERE UserOrGroupId = :roleGroupId]);
    System.debug('member of role group itself ' + [SELECT COUNT() FROM GroupMember WHERE GroupId = :roleGroupId]);
    try {
        insert new GroupMember(GroupId = regular.Id, UserOrGroupId = roleGroupId);
        System.debug('twice ok');
    } catch (Exception e) {
        System.debug('twice ' + e.getTypeName() + ': ' + e.getMessage());
    }
    try {
        insert new GroupMember(GroupId = regular.Id, UserOrGroupId = UserInfo.getUserId());
        System.debug('user ok');
    } catch (Exception e) {
        System.debug('user ' + e.getTypeName() + ': ' + e.getMessage());
    }
    System.debug('members after ' + [SELECT COUNT() FROM GroupMember WHERE GroupId = :regular.Id]);
} finally {
    delete regular;
    delete r;
}
