// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// A second share row for the same record, principal and RowCause of a private custom object: the level it leaves, the Id it answers, two rows of one statement, and the Id prefix of a share row.
// Observations are reported through Assert.fail.
@IsTest
private class Tst_ShareRepeat {
    static Sb_Private__Share share(Id parent, Id who, String level) {
        return new Sb_Private__Share(ParentId = parent, UserOrGroupId = who, AccessLevel = level);
    }

    static String rows(Id parent) {
        List<String> out = new List<String>();
        for (Sb_Private__Share s : [SELECT AccessLevel, RowCause FROM Sb_Private__Share WHERE ParentId = :parent AND RowCause != 'Owner' ORDER BY RowCause, AccessLevel]) out.add(s.AccessLevel + '/' + s.RowCause);
        return String.valueOf(out);
    }

    static String said(Database.SaveResult r) {
        return r.isSuccess() ? 'ok' : r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage();
    }

    static void clear(Id parent) {
        delete [SELECT Id FROM Sb_Private__Share WHERE ParentId = :parent AND RowCause != 'Owner'];
    }

    static String pair(Id parent, Id who, String first, String second) {
        Database.SaveResult a = Database.insert(share(parent, who, first), false);
        Database.SaveResult b = Database.insert(share(parent, who, second), false);
        String out = first + ',' + second + ': ' + said(a) + ', ' + said(b) + (a.isSuccess() && b.isSuccess() ? ' same id ' + (a.getId() == b.getId()) : '') + ' rows ' + rows(parent);
        clear(parent);
        return out;
    }

    static String observe(Id who) {
        Sb_Private__c rec = new Sb_Private__c(Name = 'repeat');
        insert rec;
        List<String> out = new List<String>{ pair(rec.Id, who, 'Read', 'Edit'), pair(rec.Id, who, 'Edit', 'Read'), pair(rec.Id, who, 'Read', 'Read') };
        for (String levels : new List<String>{ 'Read,Edit', 'Edit,Read', 'Read,Read' }) {
            List<String> batch = new List<String>();
            Set<Id> ids = new Set<Id>();
            for (Database.SaveResult r : Database.insert(new List<SObject>{ share(rec.Id, who, levels.substringBefore(',')), share(rec.Id, who, levels.substringAfter(',')) }, false)) {
                if (r.isSuccess()) ids.add(r.getId());
                batch.add(said(r));
            }
            out.add('one statement ' + levels + ' ' + batch + ' ids ' + ids.size() + ' rows ' + rows(rec.Id));
            clear(rec.Id);
        }
        insert share(rec.Id, who, 'Read');
        Sb_Private__Share reason = share(rec.Id, who, 'Edit');
        reason.RowCause = Schema.Sb_Private__Share.RowCause.Sb_Reason__c;
        out.add('other cause ' + said(Database.insert(reason, false)) + ' rows ' + rows(rec.Id));
        out.add('prefix ' + String.valueOf([SELECT Id FROM Sb_Private__Share WHERE ParentId = :rec.Id AND RowCause = 'Owner'].Id).left(3) + ' manual ' + String.valueOf([SELECT Id FROM Sb_Private__Share WHERE ParentId = :rec.Id AND RowCause = 'Manual'].Id).left(3) + ' describe ' + Sb_Private__Share.SObjectType.getDescribe().getKeyPrefix());
        return String.join(out, ' | ');
    }

    @IsTest static void group() {
        Group g = [SELECT Id FROM Group WHERE DeveloperName = 'Sb_ShRuleTo'];
        Assert.fail(observe(g.Id));
    }

    @IsTest static void user() {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Rp', Alias = 'rpt', Email = 'rpt@example.com', Username = 'rpt.repeat@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) { insert u; }
        Assert.fail(observe(u.Id));
    }
}
