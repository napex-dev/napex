// variant: org-wide-email
// What a flow's logged Send Email from an org-wide address is refused for, and which refusal comes first. The address and its name are reported as comparisons only.
@IsTest
private class Tst_FlowEmailLogOrgWideRefused {
    static OrgWideEmailAddress owa = [SELECT Id, Address, DisplayName FROM OrgWideEmailAddress LIMIT 1];
    static Map<Id, String> names = new Map<Id, String>{ UserInfo.getUserId() => 'me' };
    static List<String> lines = new List<String>();

    static String who(Id x) {
        return x == null ? 'null' : names.containsKey(x) ? names.get(x) : 'another ' + x.getSObjectType();
    }

    static String sender(String s) {
        if (s == null) return 'null';
        if (s.equals(owa.Address)) return 'the address';
        if (s.equalsIgnoreCase(owa.Address)) return 'the address in another case';
        if (s.equals(owa.DisplayName)) return 'the display name';
        if (s.equalsIgnoreCase(UserInfo.getUserEmail())) return 'my email';
        return s.equals(UserInfo.getName()) ? 'my name' : 'another text';
    }

    static String flat(String s) {
        if (s == null) return 'null';
        String out = s.replaceAll('https://[^"]+/servlet/servlet\\.ImageServer\\?oid=00D\\w{12}&esid=018\\w{12}&from=int', 'TRACKER').replaceAll('Error ID: [0-9()-]+( \\([0-9-]+\\))?', 'Error ID: x');
        out = out.replace(owa.Address, 'ADDRESS').replace(owa.DisplayName, 'DISPLAY NAME').replace(UserInfo.getUserEmail(), 'MY EMAIL');
        for (Id i : names.keySet()) out = out.replace(i, names.get(i)).replace(String.valueOf(i).left(15), names.get(i));
        return out.replace('\r', '\\r').replace('\n', '\\n');
    }

    static void report() {
        for (Task t : [SELECT Id, Subject, Status, Priority, TaskSubtype, IsClosed, WhoId, WhatId, OwnerId, ActivityDate, Description FROM Task]) {
            names.put(t.Id, 'the task');
            lines.add('Task ' + t.Subject + '|' + t.Status + '|' + t.Priority + '|' + t.TaskSubtype + '|' + t.IsClosed + '|who ' + who(t.WhoId) + '|what ' + who(t.WhatId) + '|owner ' + who(t.OwnerId) + '|due ' + (t.ActivityDate == null ? 'null' : String.valueOf(Date.today().daysBetween(t.ActivityDate))) + '|' + flat(t.Description));
        }
        for (EmailMessage m : [SELECT Id, Subject, ToAddress, CcAddress, BccAddress, FromAddress, FromName, ValidatedFromAddress, Status, Incoming, TextBody, HtmlBody, RelatedToId, ActivityId, MessageDate, EmailTemplateId FROM EmailMessage]) {
            lines.add('EmailMessage ' + m.Subject + '|to ' + m.ToAddress + '|cc ' + m.CcAddress + '|bcc ' + m.BccAddress + '|from ' + sender(m.FromAddress) + '|from name ' + sender(m.FromName) + '|validated ' + sender(m.ValidatedFromAddress) + '|' + m.Status + '|' + m.Incoming + '|related ' + who(m.RelatedToId) + '|activity ' + who(m.ActivityId) + '|dated ' + (m.MessageDate != null) + '|template ' + who(m.EmailTemplateId));
            lines.add('text ' + flat(m.TextBody));
            lines.add('html ' + flat(m.HtmlBody));
            for (EmailMessageRelation r : [SELECT RelationType, RelationId, RelationAddress, RelationObjectType FROM EmailMessageRelation WHERE EmailMessageId = :m.Id ORDER BY RelationType, RelationAddress]) {
                lines.add('relation ' + r.RelationType + '|' + who(r.RelationId) + '|' + (r.RelationType == 'FromAddress' ? sender(r.RelationAddress) : r.RelationAddress) + '|' + r.RelationObjectType);
            }
        }
        Assert.fail(String.join(lines, ' // '));
    }

    static void logged(Map<String, Object> inputs) {
        if (!inputs.containsKey('vSender')) inputs.put('vSender', owa.Address);
        if (!inputs.containsKey('vTemplate')) inputs.putAll(new Map<String, Object>{ 'vSubject' => 'from the organisation', 'vBody' => 'See Spot run.' });
        Integer before = Limits.getEmailInvocations();
        try {
            Flow.Interview.createInterview('Sb_Email_Log_Org_Wide', inputs).start();
            lines.add('sent, invocations ' + (Limits.getEmailInvocations() - before));
        } catch (Exception e) {
            lines.add(e.getTypeName() + ': ' + flat(e.getMessage()));
        }
        report();
    }

    static void saved(String address, String recipient, String mode) {
        try {
            insert new Sb_Flow__c(Name = recipient, Mode__c = mode, Note__c = address);
            lines.add('saved');
        } catch (Exception e) {
            lines.add(e.getTypeName() + ': ' + flat(e.getMessage()));
        }
        report();
    }

    static Account account() {
        Account a = new Account(Name = 'Org Wide Account');
        insert a;
        names.put(a.Id, 'the account');
        return a;
    }

    static Contact contact(String email) {
        Contact c = new Contact(FirstName = 'Carla', LastName = 'Org Wide', Email = email);
        insert c;
        names.put(c.Id, 'the contact');
        return c;
    }

    static Id template(String kind) {
        EmailTemplate t = kind == 'failing'
            ? new EmailTemplate(Name = 'Sb_Owa', DeveloperName = 'Sb_Owa', TemplateType = 'custom', UiType = 'SFX', FolderId = UserInfo.getUserId(), IsActive = true, Subject = 'Bad', HtmlValue = '<p>{{{Account.Name}}}</p>')
            : new EmailTemplate(Name = 'Sb_Owa', DeveloperName = 'Sb_Owa', TemplateType = kind, FolderId = UserInfo.getUserId(), IsActive = true, Subject = 'Hello {!Contact.FirstName}', Body = 'Dear {!Contact.LastName}');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert t;
        }
        names.put(t.Id, 'the template');
        return t.Id;
    }

    @IsTest
    static void senderInCapitals() {
        logged(new Map<String, Object>{ 'vSender' => owa.Address.toUpperCase(), 'vRecipient' => contact('sandbar-contact@example.com').Id });
    }

    @IsTest
    static void missingSender() {
        saved('sandbar-missing@example.com', 'none', 'olog_');
    }

    @IsTest
    static void blankSender() {
        saved(null, 'none', 'olog_');
    }

    @IsTest
    static void missingSenderOfTemplate() {
        saved('sandbar-missing@example.com', contact('sandbar-contact@example.com').Id, 'otml_' + template('text'));
    }

    @IsTest
    static void missingSenderAndBadRecipient() {
        saved('sandbar-missing@example.com', 'abc', 'olog_');
    }

    @IsTest
    static void missingSenderAndMuteRecipient() {
        saved('sandbar-missing@example.com', contact(null).Id, 'olog_');
    }

    @IsTest
    static void missingSenderAndBadRelated() {
        saved('sandbar-missing@example.com', 'none', 'olog_abc');
    }

    @IsTest
    static void missingSenderAndMissingRelated() {
        saved('sandbar-missing@example.com', 'none', 'olog_001000000000001AAA');
    }

    @IsTest
    static void missingSenderAndMissingTemplate() {
        saved('sandbar-missing@example.com', contact('sandbar-contact@example.com').Id, 'otml_abc');
    }

    @IsTest
    static void muteRecipient() {
        saved(owa.Address, contact(null).Id, 'olog_');
    }

    @IsTest
    static void senderInCapitalsNotLogged() {
        saved(owa.Address.toUpperCase(), 'none', 'ounl_');
    }

    @IsTest
    static void missingSenderAndMuteRecipientOfTemplate() {
        saved('sandbar-missing@example.com', contact(null).Id, 'otml_' + template('text'));
    }

    @IsTest
    static void missingSenderAndNoTemplate() {
        saved('sandbar-missing@example.com', contact('sandbar-contact@example.com').Id, 'otml_');
    }

    @IsTest
    static void missingSenderAndNoRecipientOfTemplate() {
        saved('sandbar-missing@example.com', 'none', 'otml_' + template('text'));
    }

    @IsTest
    static void missingSenderAndTemplateThatFails() {
        saved('sandbar-missing@example.com', contact('sandbar-contact@example.com').Id, 'otml_' + template('failing'));
    }

    @IsTest
    static void muteRecipientOfInterview() {
        logged(new Map<String, Object>{ 'vRecipient' => contact(null).Id });
    }
}
