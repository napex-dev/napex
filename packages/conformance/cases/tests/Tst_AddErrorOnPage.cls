@IsTest
private class Tst_AddErrorOnPage {
    static String messages() {
        List<String> out = new List<String>();
        for (ApexPages.Message m : ApexPages.getMessages()) {
            out.add(m.getSeverity() + ' ' + m.getSummary() + ' / ' + m.getDetail());
        }
        return ApexPages.hasMessages() + ' ' + ApexPages.hasMessages(ApexPages.Severity.ERROR) + ' [' + String.join(out, '; ') + ']';
    }

    static String thrownBy(Account a) {
        try {
            insert as system a;
            return 'saved';
        } catch (DmlException e) {
            return e.getDmlMessage(0);
        }
    }

    @IsTest
    static void onAPage() {
        Test.setCurrentPage(new PageReference('/apex/x'));
        Account blank = new Account();
        blank.Name.addError('blank name');
        Account record = new Account(Name = 'n');
        record.addError('whole <record>');
        record.Description.addError('description', false);
        System.assertEquals('', messages() + ' ' + record.hasErrors() + ' ' + record.getErrors().size() + ' ' + thrownBy(record));
    }

    @IsTest
    static void withoutASetPage() {
        Account blank = new Account();
        blank.Name.addError('blank name');
        System.assertEquals('', messages() + ' ' + blank.hasErrors() + ' ' + blank.getErrors().size());
    }
}
