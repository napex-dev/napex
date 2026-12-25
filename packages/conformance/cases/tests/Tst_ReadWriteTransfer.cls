// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// Case and Lead have the default access Public Read/Write/Transfer, Account Public Read/Write: what a user who owns nothing may read, edit, delete and hand on. Observations are reported through Assert.fail.
@IsTest
private class Tst_ReadWriteTransfer {
    static User mk(String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Rt' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.rt@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            List<PermissionSetAssignment> assigns = new List<PermissionSetAssignment>();
            for (PermissionSet s : [SELECT Id FROM PermissionSet WHERE Name = 'Sb_Conformance_Standard']) assigns.add(new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = s.Id));
            insert assigns;
        }
        return u;
    }

    static String said(Exception e) {
        return e instanceof DmlException ? ((DmlException) e).getDmlStatusCode(0) + ' ' + e.getMessage().substringAfter('first error: ') : e.getTypeName() + ' ' + e.getMessage();
    }

    static String observe(SObject rec) {
        User a = mk('rta'); User b = mk('rtb');
        insert rec;
        Id id = rec.Id;
        String name = id.getSObjectType().getDescribe().getName();
        List<String> out = new List<String>();
        System.runAs(a) {
            out.add('sees ' + Database.countQuery('SELECT COUNT() FROM ' + name + ' WHERE Id = :id'));
            for (UserRecordAccess r : [SELECT RecordId, HasReadAccess, HasEditAccess, HasDeleteAccess, HasTransferAccess, HasAllAccess, MaxAccessLevel FROM UserRecordAccess WHERE UserId = :a.Id AND RecordId = :id]) {
                out.add('access ' + r.HasReadAccess + '/' + r.HasEditAccess + '/' + r.HasDeleteAccess + '/' + r.HasTransferAccess + '/' + r.HasAllAccess + ' ' + r.MaxAccessLevel);
            }
            SObject same = id.getSObjectType().newSObject(id);
            try { update same; out.add('edit ok'); } catch (Exception e) { out.add('edit ' + said(e)); }
            same.put('OwnerId', b.Id);
            try { update same; out.add('give to another ok'); } catch (Exception e) { out.add('give to another ' + said(e)); }
            same.put('OwnerId', a.Id);
            try { update same; out.add('take ok'); } catch (Exception e) { out.add('take ' + said(e)); }
        }
        SObject back = id.getSObjectType().newSObject(id);
        back.put('OwnerId', UserInfo.getUserId());
        update back;
        System.runAs(a) {
            try { delete id.getSObjectType().newSObject(id); out.add('delete ok'); } catch (Exception e) { out.add('delete ' + said(e)); }
        }
        return String.join(out, ' | ').replaceAll('\\b00[0-9a-zA-Z][a-zA-Z0-9]{15}\\b', '<id18>').replaceAll('\\b00[0-9a-zA-Z][a-zA-Z0-9]{12}\\b', '<id15>');
    }

    static String untouched(SObject rec, User a) {
        insert rec;
        String out = 'delete ok';
        System.runAs(a) {
            try { delete rec.getSObjectType().newSObject(rec.Id); } catch (Exception e) { out = said(e); }
        }
        return out.replaceAll('\\b00[0-9a-zA-Z][a-zA-Z0-9]{15}\\b', '<id18>').replaceAll('\\b00[0-9a-zA-Z][a-zA-Z0-9]{12}\\b', '<id15>');
    }

    @IsTest static void deletedUntouched() {
        User a = mk('rtun9');
        Assert.fail('lead ' + untouched(new Lead(LastName = 'Rt', Company = 'Rt Co'), a) + ' | case ' + untouched(new Case(Subject = 'Rt Case'), a));
    }

    static String formerOwner(SObject rec, User a) {
        rec.put('OwnerId', a.Id);
        insert rec;
        Id id = rec.Id;
        SObject back = id.getSObjectType().newSObject(id);
        back.put('OwnerId', UserInfo.getUserId());
        update back;
        String out = '';
        System.runAs(a) {
            for (UserRecordAccess r : [SELECT RecordId, HasDeleteAccess, HasAllAccess, MaxAccessLevel FROM UserRecordAccess WHERE UserId = :a.Id AND RecordId = :id]) out = r.HasDeleteAccess + '/' + r.HasAllAccess + ' ' + r.MaxAccessLevel;
            try { delete id.getSObjectType().newSObject(id); out += ' delete ok'; } catch (Exception e) { out += ' ' + said(e); }
        }
        return out.replaceAll('\\b00[0-9a-zA-Z][a-zA-Z0-9]{15}\\b', '<id18>').replaceAll('\\b00[0-9a-zA-Z][a-zA-Z0-9]{12}\\b', '<id15>');
    }

    @IsTest static void formerOwners() {
        User a = mk('rtfo9');
        Assert.fail('case ' + formerOwner(new Case(Subject = 'Rt Case'), a) + ' | lead ' + formerOwner(new Lead(LastName = 'Rt', Company = 'Rt Co'), a) + ' | account ' + formerOwner(new Account(Name = 'Rt Acme'), a));
    }

    @IsTest static void lead() { Assert.fail(observe(new Lead(LastName = 'Rt', Company = 'Rt Co'))); }
    @IsTest static void caseRecord() { Assert.fail(observe(new Case(Subject = 'Rt Case'))); }
    @IsTest static void account() { Assert.fail(observe(new Account(Name = 'Rt Acme'))); }
}
