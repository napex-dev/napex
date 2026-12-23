// What a muting permission set takes from a custom permission and from View All and Modify All, by the ways a user can hold the muted member (docs/explanation/design/access.md).
// Sb_MuteMember grants Sb_Muted and all of Sb_Private__c, View All and Modify All included. Sb_GroupMuteRec holds it with Sb_MuteRec, which mutes Sb_Muted, View All and Modify All; Sb_GroupUnmutedRec holds it alone.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_MutedAccess {
    static User plain(String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Mut', Alias = alias, Email = alias + '@example.com', Username = alias + '.mut@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) { insert u; }
        return u;
    }

    static Id groupId(String name) {
        return [SELECT Id FROM PermissionSetGroup WHERE DeveloperName = :name].Id;
    }

    static Id ownSetId(String name) {
        return [SELECT Id FROM PermissionSet WHERE PermissionSetGroupId = :groupId(name)].Id;
    }

    static Id memberId() {
        return [SELECT Id FROM PermissionSet WHERE Name = 'Sb_MuteMember'].Id;
    }

    static void assign(User u, List<PermissionSetAssignment> rows) {
        for (PermissionSetAssignment a : rows) a.AssigneeId = u.Id;
        System.runAs(new User(Id = UserInfo.getUserId())) { insert rows; }
    }

    static void report(User u) {
        Sb_Private__c row = new Sb_Private__c(Name = 'row');
        System.runAs(new User(Id = UserInfo.getUserId())) { insert row; }
        List<String> out = new List<String>();
        System.runAs(u) {
            out.add('custom ' + FeatureManagement.checkPermission('Sb_Muted'));
            Schema.DescribeSObjectResult d = Sb_Private__c.SObjectType.getDescribe();
            out.add('object ' + d.isAccessible() + '/' + d.isCreateable() + '/' + d.isUpdateable() + '/' + d.isDeletable());
            try { out.add('query ' + Database.query('SELECT Id FROM Sb_Private__c', AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add('query ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { update as user new Sb_Private__c(Id = row.Id, Name = 'mine'); out.add('update ok'); } catch (DmlException e) { out.add('update ' + e.getDmlStatusCode(0)); } catch (Exception e) { out.add('update ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void groupMutedAlone() {
        User u = plain('mut1');
        assign(u, new List<PermissionSetAssignment>{ new PermissionSetAssignment(PermissionSetGroupId = groupId('Sb_GroupMuteRec')) });
        report(u);
    }

    @IsTest static void groupMutedAndMemberDirectly() {
        User u = plain('mut2');
        assign(u, new List<PermissionSetAssignment>{ new PermissionSetAssignment(PermissionSetGroupId = groupId('Sb_GroupMuteRec')), new PermissionSetAssignment(PermissionSetId = memberId()) });
        report(u);
    }

    @IsTest static void groupMutedAndUnmutedGroup() {
        User u = plain('mut3');
        assign(u, new List<PermissionSetAssignment>{ new PermissionSetAssignment(PermissionSetGroupId = groupId('Sb_GroupMuteRec')), new PermissionSetAssignment(PermissionSetGroupId = groupId('Sb_GroupUnmutedRec')) });
        report(u);
    }

    @IsTest static void unmutedGroupAlone() {
        User u = plain('mut4');
        assign(u, new List<PermissionSetAssignment>{ new PermissionSetAssignment(PermissionSetGroupId = groupId('Sb_GroupUnmutedRec')) });
        report(u);
    }

    @IsTest static void ownSetOfTheMutedGroupDirectly() {
        User u = plain('mut5');
        try {
            assign(u, new List<PermissionSetAssignment>{ new PermissionSetAssignment(PermissionSetId = ownSetId('Sb_GroupMuteRec')) });
        } catch (DmlException e) {
            Assert.fail('assign ' + e.getDmlStatusCode(0) + ' ' + e.getDmlMessage(0));
        }
        List<String> rows = new List<String>();
        for (PermissionSetAssignment a : [SELECT PermissionSet.Name, PermissionSetGroup.DeveloperName FROM PermissionSetAssignment WHERE AssigneeId = :u.Id AND PermissionSet.IsOwnedByProfile = false]) {
            rows.add(a.PermissionSet.Name + '/' + a.PermissionSetGroup.DeveloperName);
        }
        System.debug(rows);
        report(u);
    }

    @IsTest static void rowsOfTheMutedPermission() {
        Id cp = [SELECT Id FROM CustomPermission WHERE DeveloperName = 'Sb_Muted'].Id;
        List<String> out = new List<String>();
        List<String> parents = new List<String>();
        for (SetupEntityAccess a : [SELECT Parent.Name, Parent.Type, SetupEntityType FROM SetupEntityAccess WHERE SetupEntityId = :cp]) {
            parents.add(a.Parent.Name + '/' + a.Parent.Type + '/' + a.SetupEntityType);
        }
        parents.sort();
        out.add('granted ' + String.join(parents, ', '));
        // Which queries see the row the muting set has of its own.
        out.add('count by permission ' + [SELECT COUNT() FROM SetupEntityAccess WHERE SetupEntityId = :cp]);
        out.add('rows by permission ' + [SELECT Id, ParentId FROM SetupEntityAccess WHERE SetupEntityId = :cp].size());
        out.add('rows with the parent name ' + [SELECT Parent.Name FROM SetupEntityAccess WHERE SetupEntityId = :cp].size());
        Id muting;
        for (PermissionSetGroupComponent c : [SELECT PermissionSetId FROM PermissionSetGroupComponent WHERE PermissionSetGroupId = :groupId('Sb_GroupMuteRec')]) {
            if (String.valueOf(c.PermissionSetId).startsWith('0QM')) muting = c.PermissionSetId;
        }
        out.add('muting set rows ' + [SELECT COUNT() FROM SetupEntityAccess WHERE ParentId = :muting]);
        out.add('own muted set rows ' + [SELECT COUNT() FROM SetupEntityAccess WHERE ParentId = :ownSetId('Sb_GroupMuteRec')]);
        out.add('own unmuted set rows ' + [SELECT COUNT() FROM SetupEntityAccess WHERE ParentId = :ownSetId('Sb_GroupUnmutedRec')]);
        for (ObjectPermissions o : [SELECT Parent.Name, PermissionsRead, PermissionsViewAllRecords, PermissionsModifyAllRecords FROM ObjectPermissions WHERE SobjectType = 'Sb_Private__c' AND Parent.Name IN ('Sb_GroupMuteRec', 'Sb_GroupUnmutedRec') ORDER BY Parent.Name]) {
            out.add('object rows ' + o.Parent.Name + ' ' + o.PermissionsRead + '/' + o.PermissionsViewAllRecords + '/' + o.PermissionsModifyAllRecords);
        }
        Assert.fail(String.join(out, ' | '));
    }
}
