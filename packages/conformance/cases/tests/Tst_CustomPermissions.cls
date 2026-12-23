// Observations are reported through Assert.fail so the recording carries them in the method's message.
// The custom permission Sb_Perm, the permission set Sb_Conformance that grants it and the group Sb_Group that holds that set are in org/main.
@IsTest
private class Tst_CustomPermissions {
    @IsTest
    static void rowsOfACustomPermission() {
        List<String> out = new List<String>();
        List<CustomPermission> rows = [SELECT DeveloperName, MasterLabel, NamespacePrefix, IsLicensed, Description, Language FROM CustomPermission WHERE DeveloperName IN ('Sb_Perm', 'AsyncRequeue') ORDER BY DeveloperName];
        for (CustomPermission p : rows) out.add(p.DeveloperName + '/' + p.MasterLabel + '/' + p.NamespacePrefix + '/' + p.IsLicensed + '/' + p.Description + '/' + p.Language);
        out.add('count ' + [SELECT COUNT() FROM CustomPermission WHERE DeveloperName = 'Sb_Perm']);
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void grantedThroughSetsAndGroups() {
        List<String> out = new List<String>();
        CustomPermission p = [SELECT Id FROM CustomPermission WHERE DeveloperName = 'Sb_Perm'];
        for (SetupEntityAccess a : [SELECT Parent.Name, Parent.Type, SetupEntityType FROM SetupEntityAccess WHERE SetupEntityId = :p.Id ORDER BY Parent.Name]) {
            out.add('access ' + a.Parent.Name + '/' + a.Parent.Type + '/' + a.SetupEntityType);
        }
        List<String> parts = new List<String>();
        for (PermissionSetGroupComponent c : [SELECT PermissionSetGroup.DeveloperName, PermissionSet.Name FROM PermissionSetGroupComponent WHERE PermissionSetGroup.DeveloperName = 'Sb_Group']) {
            parts.add(c.PermissionSetGroup.DeveloperName + '>' + c.PermissionSet.Name);
        }
        out.add('components ' + parts);
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void aUserOfAGroupHasThePermission() {
        User u = new User(LastName = 'Sbgroupperm', Alias = 'sbgp', Email = 'sbgp@example.com', Username = 'sbgp.perm@example.com.sbx', ProfileId = [SELECT Id FROM Profile WHERE Name = 'Standard User'].Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        insert u;
        insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetGroupId = [SELECT Id FROM PermissionSetGroup WHERE DeveloperName = 'Sb_Group'].Id);
        Boolean has;
        System.runAs(u) {
            has = FeatureManagement.checkPermission('Sb_Perm');
        }
        Assert.fail('through the group ' + has);
    }
}
