@IsTest
private class Tst_CursorLimits {
    static String counts() {
        return 'cursors ' + Limits.getApexCursors() + ' rows ' + Limits.getApexCursorRows() + ' fetches ' + Limits.getFetchCallsOnApexCursor() + ' pagination ' + Limits.getApexPaginationCursors() + ' rows ' + Limits.getApexPaginationCursorRows();
    }

    static List<Account> three() {
        List<Account> made = new List<Account>{ new Account(Name = 'cl1'), new Account(Name = 'cl2'), new Account(Name = 'cl3') };
        insert made;
        return made;
    }

    class Fetches implements Queueable {
        Database.Cursor cur;
        Fetches(Database.Cursor cur) {
            this.cur = cur;
        }
        public void execute(QueueableContext context) {
            String before = counts();
            cur.fetch(0, 2);
            String after = counts();
            Database.getCursor('SELECT Id FROM Account');
            insert new Contact(LastName = 'job', Description = before + ' / ' + after + ' / ' + counts() + ' / ' + Limits.getLimitApexCursors() + ' ' + Limits.getLimitFetchCallsOnApexCursor() + ' ' + Limits.getLimitApexPaginationCursors());
        }
    }

    @IsTest
    static void startAndStopTest() {
        three();
        Database.Cursor cur = Database.getCursor('SELECT Id FROM Account');
        cur.fetch(0, 1);
        Database.getPaginationCursor('SELECT Id FROM Account').fetchPage(0, 1);
        List<String> out = new List<String>{ counts() };
        Test.startTest();
        out.add(counts());
        cur.fetch(0, 2);
        out.add(counts());
        Test.stopTest();
        out.add(counts());
        System.assertEquals('', String.join(out, ' / '));
    }

    @IsTest
    static void queueable() {
        three();
        Database.Cursor cur = Database.getCursor('SELECT Id FROM Account');
        Test.startTest();
        System.enqueueJob(new Fetches(cur));
        Test.stopTest();
        System.assertEquals('', [SELECT Description FROM Contact WHERE LastName = 'job'].Description + ' / after ' + counts());
    }

    @IsTest
    static void refusedDml() {
        three();
        Database.getCursor('SELECT Id FROM Account').fetch(0, 1);
        try {
            insert new Account();
        } catch (DmlException e) {
        }
        System.assertEquals('', counts());
    }

    @IsTest
    static void partialRefusal() {
        three();
        List<Account> rows = new List<Account>{ new Account(Name = 'Sbcursor ok'), new Account() };
        Database.insert(rows, false);
        System.assertEquals('', counts() + ' queries ' + Limits.getQueries() + ' rows ' + Limits.getQueryRows());
    }

    @IsTest
    static void wholeRefusal() {
        three();
        try {
            insert new List<Account>{ new Account(Name = 'Sbcursor ok'), new Account() };
        } catch (DmlException e) {
        }
        System.assertEquals('', counts() + ' queries ' + Limits.getQueries() + ' rows ' + Limits.getQueryRows());
    }
}
