// Messaging.renderStoredEmailTemplate on text, custom and Lightning templates: {!Object.Field} and {{{Recipient.Field}}} merge fields against whoId and whatId,
// null who and what, null and missing fields, the render errors, the four-argument overload; and the flow Send Email with useEmailTemplate (flow Sb_Email_Template).
@IsTest
private class Tst_RenderTemplate {
    // A template is a setup record: it is inserted apart from the data (mixed DML).
    private static Id template(String name, String type, String uiType, String subject, String body, String html) {
        EmailTemplate t = new EmailTemplate(Name = name, DeveloperName = name, TemplateType = type, FolderId = UserInfo.getUserId(), IsActive = true, Subject = subject, Body = body, HtmlValue = html);
        if (uiType != null) t.UiType = uiType;
        System.runAs(new User(Id = UserInfo.getUserId())) { insert t; }
        return t.Id;
    }

    private static Contact contact() {
        Contact c = new Contact(LastName = 'SbRend', FirstName = 'Jane', Email = 'sbrend@example.com');
        insert c;
        return c;
    }

    private static Account account() {
        Account a = new Account(Name = 'Sb Rend Acme', Phone = '555');
        insert a;
        return a;
    }

    @IsTest
    static void textTemplate() {
        Id tid = template('Sb_Rt_Text', 'text', null, 'Hi {!Contact.FirstName} re {!Account.Name} {!Contact.Birthdate}', 'Dear {!Contact.LastName} / {!Account.Phone} / {!Contact.Email}', null);
        Contact c = contact();
        Account a = account();
        Messaging.SingleEmailMessage m = Messaging.renderStoredEmailTemplate(tid, c.Id, a.Id);
        System.assertEquals('Hi Jane re Sb Rend Acme ', m.getSubject());
        System.assertEquals('Dear SbRend / 555 / sbrend@example.com', m.getPlainTextBody());
        System.assertEquals(null, m.getHtmlBody());
        System.assertEquals(tid, m.getTemplateId());
        System.assertEquals(c.Id, m.getTargetObjectId());
        System.assertEquals(a.Id, m.getWhatId());
        System.assertEquals(null, m.getToAddresses());
        System.assertEquals(true, m.getSaveAsActivity());
        m = Messaging.renderStoredEmailTemplate(tid, null, null);
        System.assertEquals('Hi  re  ', m.getSubject());
        System.assertEquals('Dear  /  / ', m.getPlainTextBody());
        System.assertEquals(null, m.getTargetObjectId());
        System.assertEquals(null, m.getWhatId());
        m = Messaging.renderStoredEmailTemplate(tid, c.Id, null);
        System.assertEquals('Hi Jane re  ', m.getSubject());
        System.assertEquals('Dear SbRend /  / sbrend@example.com', m.getPlainTextBody());
        m = Messaging.renderStoredEmailTemplate(tid, null, a.Id);
        System.assertEquals('Hi  re Sb Rend Acme ', m.getSubject());
        System.assertEquals('Dear  / 555 / ', m.getPlainTextBody());
    }

    @IsTest
    static void customTemplate() {
        Id tid = template('Sb_Rt_Custom', 'custom', null, 'S {!Contact.Name}', 'plain {!Contact.LastName}', '<p>{!Contact.LastName} &amp; {!Account.Name}</p>');
        Contact c = contact();
        Account a = account();
        Messaging.SingleEmailMessage m = Messaging.renderStoredEmailTemplate(tid, c.Id, a.Id);
        System.assertEquals('S Jane SbRend', m.getSubject());
        System.assertEquals('plain SbRend', m.getPlainTextBody());
        System.assertEquals('<p>SbRend &amp; Sb Rend Acme</p>', m.getHtmlBody());
        m = Messaging.renderStoredEmailTemplate(tid, null, null);
        System.assertEquals('S ', m.getSubject());
        System.assertEquals('plain ', m.getPlainTextBody());
        System.assertEquals('<p> &amp; </p>', m.getHtmlBody());
        m = Messaging.renderStoredEmailTemplate(tid, c.Id, null);
        System.assertEquals('<p>SbRend &amp; </p>', m.getHtmlBody());
        m = Messaging.renderStoredEmailTemplate(tid, null, a.Id);
        System.assertEquals('S ', m.getSubject());
        System.assertEquals('<p> &amp; Sb Rend Acme</p>', m.getHtmlBody());
    }

    @IsTest
    static void lightningTemplate() {
        Id tid = template('Sb_Rt_Lightning', 'custom', 'SFX', 'L {{{Recipient.FirstName}}} {{{Account.Name}}}', null, '<p>{{{Recipient.LastName}}} / {{{Account.Phone}}} / [{{{Recipient.Missing__c}}}]</p>');
        Id bad = template('Sb_Rt_Bad', 'custom', 'SFX', 'Bad', null, '<p>{{{Contact.LastName}}}</p>');
        Contact c = contact();
        Account a = account();
        Messaging.SingleEmailMessage m = Messaging.renderStoredEmailTemplate(tid, c.Id, a.Id);
        System.assertEquals('L Jane Sb Rend Acme', m.getSubject());
        System.assertEquals('', m.getPlainTextBody());
        System.assertEquals('<p>SbRend / 555 / []</p>', m.getHtmlBody());
        System.assertEquals(c.Id, m.getTargetObjectId());
        System.assertEquals(a.Id, m.getWhatId());
        // Recipient needs a who and the object prefix a what; Contact, User and RelatedTo are no prefix at all.
        for (Integer i = 1; i < 4; i++) {
            Id who = i == 2 ? c.Id : null;
            Id what = i == 3 ? a.Id : null;
            try {
                Messaging.renderStoredEmailTemplate(tid, who, what);
                System.assert(false, 'expected a render error');
            } catch (EmailTemplateRenderException e) {
                String prefix = who == null ? 'Recipient' : 'Account';
                System.assertEquals('EMAIL_TEMPLATE_MERGEFIELD_ERROR: We don\'t recognize the field prefix ' + prefix + '. Associate a record that matches the prefix or update the template to remove the merge field from the body, subject, or letterhead.\n', e.getMessage());
            }
        }
        try {
            Messaging.renderStoredEmailTemplate(bad, c.Id, a.Id);
            System.assert(false, 'expected a render error');
        } catch (EmailTemplateRenderException e) {
            System.assertEquals('EMAIL_TEMPLATE_MERGEFIELD_ERROR: We don\'t recognize the field prefix Contact. Associate a record that matches the prefix or update the template to remove the merge field from the body, subject, or letterhead.\n', e.getMessage());
        }
    }

    @IsTest
    static void oddMergeFieldsAndArguments() {
        Id tid = template('Sb_Rt_Odd', 'text', null, 'Odd', '{!Account.Missing__c} / {!Lead.Name} / {!Contact.Name}', null);
        Contact c = contact();
        Account a = account();
        // The four-argument overload renders the same for each option; Lead and Contact are both the who's prefix; a field the object lacks is blank.
        for (Messaging.AttachmentRetrievalOption o : Messaging.AttachmentRetrievalOption.values()) {
            Messaging.SingleEmailMessage m = Messaging.renderStoredEmailTemplate(tid, c.Id, a.Id, o);
            System.assertEquals(' / Jane SbRend / Jane SbRend', m.getPlainTextBody());
        }
        System.assertEquals(3, Messaging.AttachmentRetrievalOption.values().size());
        System.assertEquals(' /  / ', Messaging.renderStoredEmailTemplate(tid, null, null, Messaging.AttachmentRetrievalOption.NONE).getPlainTextBody());
        try {
            Messaging.renderStoredEmailTemplate(null, c.Id, a.Id);
            System.assert(false, 'expected a render error');
        } catch (EmailTemplateRenderException e) {
            System.assertEquals('INVALID_ID_FIELD: The supplied templateId is not a valid EmailTemplate ID: null\n', e.getMessage());
        }
        try {
            Messaging.renderStoredEmailTemplate(a.Id, c.Id, a.Id);
            System.assert(false, 'expected a render error');
        } catch (EmailTemplateRenderException e) {
            System.assertEquals('INVALID_ID_FIELD: The supplied templateId is not a valid EmailTemplate ID: ' + a.Id + '\n', e.getMessage());
        }
    }

    @IsTest
    static void flowSendEmailWithTemplate() {
        template('Sb_Rt_FlowText', 'text', null, 'Hi {!Contact.FirstName} re {!Account.Name}', 'Dear {!Contact.LastName} / {!Account.Phone}', null);
        template('Sb_Rt_FlowLightning', 'custom', 'SFX', 'L {{{Recipient.FirstName}}} {{{Account.Name}}}', null, '<p>{{{Recipient.LastName}}} / {{{Account.Phone}}}</p>');
        contact();
        account();
        for (String tmpl : new List<String>{ 'Sb_Rt_FlowText', 'Sb_Rt_FlowLightning' }) {
            Integer e0 = Limits.getEmailInvocations();
            insert new Sb_Flow__c(Name = tmpl, Mode__c = 'eml_tmpl', Note__c = tmpl);
            System.assertEquals(0, Limits.getEmailInvocations() - e0, tmpl);
        }
    }
}
