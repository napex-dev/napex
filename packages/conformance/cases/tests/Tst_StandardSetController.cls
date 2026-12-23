// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_StandardSetController {
    static List<Account> makeAccounts(Integer n) {
        List<Account> accs = new List<Account>();
        for (Integer i = 0; i < n; i++) {
            accs.add(new Account(Name = 'Ssc ' + String.valueOf(100 + i)));
        }
        insert accs;
        return [SELECT Id, Name FROM Account WHERE Name LIKE 'Ssc %' ORDER BY Name];
    }

    static String names(List<SObject> rows) {
        List<String> out = new List<String>();
        for (SObject r : rows) {
            out.add(((Account) r).Name.substring(4));
        }
        return String.join(out, ',');
    }

    @IsTest
    static void listDefaults() {
        List<Account> accs = makeAccounts(5);
        ApexPages.StandardSetController c = new ApexPages.StandardSetController(accs);
        Assert.fail('defaults size=' + c.getResultSize() + ' records=' + c.getRecords().size() + ' page=' + c.getPageNumber() + ' pageSize=' + c.getPageSize() + ' next=' + c.getHasNext() + ' prev=' + c.getHasPrevious() + ' selected=' + c.getSelected().size() + ' filter=' + c.getFilterId());
    }

    @IsTest
    static void selected() {
        List<Account> accs = makeAccounts(5);
        ApexPages.StandardSetController c = new ApexPages.StandardSetController(accs);
        c.setSelected(new List<Account>{ accs[3], accs[1] });
        List<SObject> sel = c.getSelected();
        List<Account> typed = (List<Account>) c.getSelected();
        Assert.fail('selected ' + names(sel) + ' typed=' + typed.size());
    }

    @IsTest
    static void selectedEmptyAndReplace() {
        List<Account> accs = makeAccounts(3);
        ApexPages.StandardSetController c = new ApexPages.StandardSetController(accs);
        c.setSelected(accs);
        c.setSelected(new List<Account>{ accs[0] });
        String first = names(c.getSelected());
        c.setSelected(new List<Account>());
        Assert.fail('replace ' + first + ' then ' + c.getSelected().size());
    }

    @IsTest
    static void selectedOutsideTheSet() {
        List<Account> accs = makeAccounts(3);
        Account other = new Account(Name = 'Ssc 999');
        insert other;
        ApexPages.StandardSetController c = new ApexPages.StandardSetController(accs);
        try {
            c.setSelected(new List<Account>{ other });
            Assert.fail('outside ' + c.getSelected().size());
        } catch (Exception e) {
            Assert.fail('outside ' + e.getTypeName() + ': ' + e.getMessage());
        }
    }

    @IsTest
    static void paging() {
        List<Account> accs = makeAccounts(25);
        ApexPages.StandardSetController c = new ApexPages.StandardSetController(accs);
        List<String> out = new List<String>();
        out.add('start page=' + c.getPageNumber() + ' size=' + c.getRecords().size());
        c.setPageSize(10);
        out.add('ps10 page=' + c.getPageNumber() + ' size=' + c.getRecords().size() + ' size=' + c.getPageSize() + ' next=' + c.getHasNext() + ' prev=' + c.getHasPrevious());
        c.next();
        out.add('next page=' + c.getPageNumber() + ' first=' + c.getRecords()[0].get('Name') + ' prev=' + c.getHasPrevious());
        c.last();
        out.add('last page=' + c.getPageNumber() + ' size=' + c.getRecords().size() + ' next=' + c.getHasNext());
        c.next();
        out.add('pastlast page=' + c.getPageNumber() + ' size=' + c.getRecords().size());
        c.previous();
        out.add('prev page=' + c.getPageNumber());
        c.first();
        out.add('first page=' + c.getPageNumber() + ' prev=' + c.getHasPrevious());
        c.previous();
        out.add('beforefirst page=' + c.getPageNumber());
        c.setPageNumber(3);
        out.add('set3 page=' + c.getPageNumber() + ' size=' + c.getRecords().size());
        c.setPageNumber(9);
        out.add('set9 page=' + c.getPageNumber() + ' size=' + c.getRecords().size());
        c.setPageSize(30);
        out.add('ps30 page=' + c.getPageNumber() + ' size=' + c.getRecords().size());
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void pageNumberEdges() {
        List<Account> accs = makeAccounts(25);
        ApexPages.StandardSetController c = new ApexPages.StandardSetController(accs);
        List<String> out = new List<String>();
        c.setPageSize(10);
        c.setPageNumber(3);
        c.setPageSize(5);
        out.add('resize3 page=' + c.getPageNumber() + ' size=' + c.getRecords().size());
        c.setPageSize(10);
        c.setPageNumber(3);
        c.setPageSize(30);
        out.add('resizeBig page=' + c.getPageNumber());
        c.setPageSize(10);
        c.setPageNumber(2);
        c.setPageNumber(0);
        out.add('zero page=' + c.getPageNumber());
        c.setPageNumber(2);
        c.setPageNumber(-1);
        out.add('neg page=' + c.getPageNumber());
        c.setPageNumber(4);
        out.add('four page=' + c.getPageNumber());
        c.setPageNumber(3);
        c.setSelected(new List<Account>{ accs[0] });
        c.next();
        out.add('selectedKept ' + c.getSelected().size());
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void pageSizeEdges() {
        List<Account> accs = makeAccounts(4);
        ApexPages.StandardSetController c = new ApexPages.StandardSetController(accs);
        List<String> out = new List<String>();
        try {
            c.setPageSize(0);
            out.add('zero ' + c.getPageSize() + ' ' + c.getRecords().size());
        } catch (Exception e) {
            out.add('zero ' + e.getTypeName() + ': ' + e.getMessage());
        }
        try {
            c.setPageSize(-1);
            out.add('neg ' + c.getPageSize());
        } catch (Exception e) {
            out.add('neg ' + e.getTypeName() + ': ' + e.getMessage());
        }
        c.setPageSize(2);
        out.add('two ' + c.getRecords().size() + ' ' + c.getResultSize());
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void emptyAndNull() {
        ApexPages.StandardSetController c = new ApexPages.StandardSetController(new List<Account>());
        List<String> out = new List<String>();
        out.add('empty size=' + c.getResultSize() + ' records=' + c.getRecords().size() + ' page=' + c.getPageNumber() + ' next=' + c.getHasNext() + ' prev=' + c.getHasPrevious());
        try {
            List<SObject> none;
            new ApexPages.StandardSetController(none);
            out.add('null ok');
        } catch (Exception e) {
            out.add('null ' + e.getTypeName() + ': ' + e.getMessage());
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void queryLocator() {
        makeAccounts(7);
        ApexPages.StandardSetController c = new ApexPages.StandardSetController(Database.getQueryLocator([SELECT Id, Name FROM Account WHERE Name LIKE 'Ssc %' ORDER BY Name]));
        c.setPageSize(3);
        Assert.fail('locator size=' + c.getResultSize() + ' records=' + names(c.getRecords()) + ' next=' + c.getHasNext());
    }

    @IsTest
    static void cancelAndSave() {
        List<Account> accs = makeAccounts(2);
        ApexPages.StandardSetController c = new ApexPages.StandardSetController(accs);
        PageReference p = c.cancel();
        accs[0].Name = 'Ssc 555';
        PageReference s = c.save();
        Assert.fail('cancel=' + (p == null ? 'null' : p.getUrl()) + ' save=' + (s == null ? 'null' : s.getUrl()) + ' name=' + [SELECT Name FROM Account WHERE Id = :accs[0].Id].Name);
    }
}
