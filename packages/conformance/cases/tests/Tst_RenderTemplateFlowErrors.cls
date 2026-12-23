// The flow Send Email with useEmailTemplate when the template cannot be used (flow Sb_Email_Template): a Lightning template whose merge field has an unrecognized prefix,
// and an emailTemplateId that is blank because the template does not exist. The insert that starts the flow fails with the flow's wrapper around the cause.
@IsTest
private class Tst_RenderTemplateFlowErrors {
    @IsTest
    static void unusableTemplate() {
        EmailTemplate t = new EmailTemplate(Name = 'Sb_Rt_FlowBad', DeveloperName = 'Sb_Rt_FlowBad', TemplateType = 'custom', UiType = 'SFX', FolderId = UserInfo.getUserId(), IsActive = true, Subject = 'Bad', HtmlValue = '<p>{{{Contact.LastName}}}</p>');
        System.runAs(new User(Id = UserInfo.getUserId())) { insert t; }
        insert new Contact(LastName = 'SbRend', FirstName = 'Jane', Email = 'sbrend@example.com');
        insert new Account(Name = 'Sb Rend Acme', Phone = '555');
        String wrapper = 'We can\'t save this record because the “Sb Email Template” process failed. Give your Salesforce admin these details. CANNOT_EXECUTE_FLOW_TRIGGER: ';
        String idPat = ' Error ID: [0-9-]+ \\(-?[0-9]+\\)';
        try {
            insert new Sb_Flow__c(Name = 'bad', Mode__c = 'eml_tmpl', Note__c = 'Sb_Rt_FlowBad');
            System.assert(false, 'expected the insert to fail');
        } catch (DmlException e) {
            System.assertEquals(StatusCode.EMAIL_TEMPLATE_PROCESSING_ERROR, e.getDmlType(0));
            System.assertEquals(wrapper + 'We don\'t recognize the field prefix Contact. Associate a record that matches the prefix or update the template to remove the merge field from the body, subject, or letterhead.\n', e.getDmlMessage(0).replaceAll(idPat, ''));
        }
        try {
            insert new Sb_Flow__c(Name = 'missing', Mode__c = 'eml_tmpl', Note__c = 'Sb_Rt_Missing');
            System.assert(false, 'expected the insert to fail');
        } catch (DmlException e) {
            System.assertEquals(StatusCode.REQUIRED_FIELD_MISSING, e.getDmlType(0));
            System.assertEquals(wrapper + 'Because you didn\'t specify an Email Template ID, the Subject parameter is required.\n', e.getDmlMessage(0).replaceAll(idPat, ''));
        }
    }
}
