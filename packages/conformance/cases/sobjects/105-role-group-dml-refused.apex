// Role groups are the platform's: what direct DML on them says.
UserRole r = new UserRole(Name = 'Sb Role Locked', DeveloperName = 'Sb_Role_Locked');
insert r;
try {
    Group roleGroup = [SELECT Id, Name, DeveloperName FROM Group WHERE RelatedId = :r.Id AND Type = 'Role' LIMIT 1];
    try {
        insert new Group(Name = 'Sb Fake Role Group', DeveloperName = 'Sb_Fake_Role_Group', Type = 'Role');
        System.debug('insert Role ok');
    } catch (Exception e) {
        System.debug('insert Role ' + e.getTypeName() + ': ' + e.getMessage());
    }
    try {
        insert new Group(Name = 'Sb Fake Role Sub Group', DeveloperName = 'Sb_Fake_Role_Sub_Group', Type = 'RoleAndSubordinates');
        System.debug('insert RoleAndSubordinates ok');
    } catch (Exception e) {
        System.debug('insert RoleAndSubordinates ' + e.getTypeName() + ': ' + e.getMessage());
    }
    try {
        roleGroup.Name = 'Sb Renamed';
        update roleGroup;
        System.debug('update ok');
    } catch (Exception e) {
        System.debug('update ' + e.getTypeName() + ': ' + e.getMessage());
    }
    try {
        delete roleGroup;
        System.debug('delete ok');
    } catch (Exception e) {
        System.debug('delete ' + e.getTypeName() + ': ' + e.getMessage());
    }
    System.debug('still there ' + [SELECT COUNT() FROM Group WHERE RelatedId = :r.Id AND Type = 'Role']);
} finally {
    delete r;
}
