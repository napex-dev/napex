// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_StandardController {
    static String url(PageReference p, Id id) {
        if (p == null) return 'null';
        String u = p.getUrl();
        if (id != null) u = u.replace(String.valueOf(id), '<id>').replace(String.valueOf(id).left(15), '<id>');
        return u.contains('retURL=') ? u.substringBefore('retURL=') + 'retURL=<test run>' : u;
    }

    @IsTest
    static void savedRecord() {
        Account a = new Account(Name = 'Std Ctrl', Industry = 'Banking');
        insert a;
        List<String> out = new List<String>();
        ApexPages.StandardController sc = new ApexPages.StandardController(a);
        out.add('id ' + (sc.getId() == a.Id));
        out.add('record same ' + (sc.getRecord() === a) + ' name ' + ((Account) sc.getRecord()).Name);
        out.add('record type ' + sc.getRecord().getSObjectType());
        out.add('view ' + url(sc.view(), a.Id));
        out.add('edit ' + url(sc.edit(), a.Id));
        out.add('cancel ' + url(sc.cancel(), a.Id));
        try { out.add('save ' + url(sc.save(), a.Id)); } catch (Exception ex) { out.add('save ' + ex.getTypeName() + ' ' + ex.getMessage()); }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void unsavedAndNull() {
        List<String> out = new List<String>();
        ApexPages.StandardController unsaved = new ApexPages.StandardController(new Contact(LastName = 'U'));
        out.add('unsaved id ' + unsaved.getId());
        try { out.add('unsaved view ' + url(unsaved.view(), null)); } catch (Exception ex) { out.add('unsaved view ' + ex.getTypeName() + ' ' + ex.getMessage()); }
        try { new ApexPages.StandardController(null); out.add('null ok'); } catch (Exception ex) { out.add('null ' + ex.getTypeName() + ' ' + ex.getMessage()); }
        try { unsaved.addFields(new List<String>{ 'Email' }); out.add('addFields ok'); } catch (Exception ex) { out.add('addFields ' + ex.getTypeName() + ' ' + ex.getMessage()); }
        Assert.fail(String.join(out, ' | '));
    }
}
