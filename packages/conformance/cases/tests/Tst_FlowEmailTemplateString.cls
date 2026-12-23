// Flow Send Email whose useEmailTemplate is the text True (a stringValue, as Flow Builder saves a picked input) with a stored template (flow Sb_Email_Template_Str):
// the insert succeeds and sends no email through Apex, as with the boolean value (Tst_RenderTemplate).
@IsTest
private class Tst_FlowEmailTemplateString {
    @IsTest
    static void useEmailTemplateAsText() {
        EmailTemplate t = new EmailTemplate(Name = 'Sb_Rt_Str', DeveloperName = 'Sb_Rt_Str', TemplateType = 'text', FolderId = UserInfo.getUserId(), IsActive = true, Subject = 'Hi {!Contact.FirstName}', Body = 'Dear {!Contact.LastName}');
        System.runAs(new User(Id = UserInfo.getUserId())) { insert t; }
        insert new Contact(LastName = 'SbRend', FirstName = 'Jane', Email = 'sbrend@example.com');
        insert new Account(Name = 'Sb Rend Acme', Phone = '555');
        Integer e0 = Limits.getEmailInvocations();
        insert new Sb_Flow__c(Name = 'str', Mode__c = 'eml_tmpl_str', Note__c = 'Sb_Rt_Str');
        System.assertEquals(0, Limits.getEmailInvocations() - e0);
    }
}
