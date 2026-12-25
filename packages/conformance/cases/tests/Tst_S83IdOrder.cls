@IsTest
private class Tst_S83IdOrder {
    private static List<Id> made() {
        List<Account> rows = new List<Account>();
        for (Integer i = 0; i < 200; i++) {
            rows.add(new Account(Name = 'Sbs83 ' + i));
        }
        insert rows;
        List<Id> ids = new List<Id>();
        for (Account row : rows) {
            ids.add(row.Id);
        }
        return ids;
    }

    private static List<Id> idsOf(List<SObject> rows) {
        List<Id> ids = new List<Id>();
        for (SObject row : rows) {
            ids.add(row.Id);
        }
        return ids;
    }

    private static List<Id> part(List<Id> ids, Integer first, Integer past) {
        List<Id> out = new List<Id>();
        for (Integer i = first; i < past; i++) {
            out.add(ids[i]);
        }
        return out;
    }

    private static List<Id> backwards(List<Id> ids) {
        List<Id> out = new List<Id>();
        for (Integer i = ids.size() - 1; i >= 0; i--) {
            out.add(ids[i]);
        }
        return out;
    }

    private static String against(List<Id> got, List<Id> expected) {
        if (got.size() != expected.size()) {
            return 'size ' + got.size() + ' for ' + expected.size();
        }
        for (Integer i = 0; i < got.size(); i++) {
            if (got[i] != expected[i]) {
                return 'differs at ' + i;
            }
        }
        return 'creation order';
    }

    @IsTest static void theIdsThemselves() {
        List<Id> ids = made();
        Integer exact = 0;
        Integer folded = 0;
        for (Integer i = 1; i < ids.size(); i++) {
            String before = ids[i - 1];
            String after = ids[i];
            if (before.compareTo(after) < 0) {
                exact++;
            }
            if (before.toLowerCase().compareTo(after.toLowerCase()) < 0) {
                folded++;
            }
        }
        System.assert(false, 'ascending by character ' + exact + ', ascending without case all ' + (folded == 199));
    }

    @IsTest static void orderById() {
        List<Id> ids = made();
        System.assert(false, 'asc ' + against(idsOf([SELECT Id FROM Account ORDER BY Id ASC]), ids)
            + ', desc reversed ' + against(idsOf([SELECT Id FROM Account ORDER BY Id DESC]), backwards(ids))
            + ', no order ' + against(idsOf([SELECT Id FROM Account]), ids));
    }

    @IsTest static void comparisons() {
        List<Id> ids = made();
        List<String> out = new List<String>();
        for (Integer at : new List<Integer>{ 9, 36, 62, 100, 150 }) {
            Id pivot = ids[at];
            out.add(at + ': gt ' + against(idsOf([SELECT Id FROM Account WHERE Id > :pivot ORDER BY Id]), part(ids, at + 1, 200))
                + ', ge ' + against(idsOf([SELECT Id FROM Account WHERE Id >= :pivot ORDER BY Id]), part(ids, at, 200))
                + ', lt ' + against(idsOf([SELECT Id FROM Account WHERE Id < :pivot ORDER BY Id]), part(ids, 0, at))
                + ', le ' + against(idsOf([SELECT Id FROM Account WHERE Id <= :pivot ORDER BY Id]), part(ids, 0, at + 1))
                + ', literal ' + against(idsOf(Database.query('SELECT Id FROM Account WHERE Id > \'' + pivot + '\' ORDER BY Id')), part(ids, at + 1, 200))
                + ', eq ' + [SELECT COUNT() FROM Account WHERE Id = :pivot]);
        }
        System.assert(false, String.join(out, '; '));
    }

    @IsTest static void keysetPages() {
        List<Id> ids = made();
        List<Id> walked = new List<Id>();
        Id last = null;
        Integer pages = 0;
        while (pages < 10) {
            List<Account> page = last == null
                ? [SELECT Id FROM Account ORDER BY Id LIMIT 30]
                : [SELECT Id FROM Account WHERE Id > :last ORDER BY Id LIMIT 30];
            if (page.isEmpty()) {
                break;
            }
            pages++;
            walked.addAll(idsOf(page));
            last = page[page.size() - 1].Id;
        }
        System.assert(false, pages + ' pages, ' + against(walked, ids));
    }

    @IsTest static void sortedLists() {
        List<Id> ids = made();
        List<Id> shuffled = new List<Id>();
        List<String> texts = new List<String>();
        for (Integer i = 0; i < 200; i++) {
            shuffled.add(ids[Math.mod(i * 77, 200)]);
            texts.add(ids[Math.mod(i * 77, 200)]);
        }
        shuffled.sort();
        texts.sort();
        List<Id> sortedTexts = new List<Id>();
        for (String text : texts) {
            sortedTexts.add(text);
        }
        System.assert(false, 'ids ' + against(shuffled, ids) + ', strings ' + against(sortedTexts, ids));
    }

    @IsTest static void lookupsAndAggregates() {
        List<Id> ids = made();
        List<Contact> contacts = new List<Contact>();
        for (Integer i = 0; i < 200; i++) {
            contacts.add(new Contact(LastName = 'Sbs83', AccountId = ids[Math.mod(i * 77, 200)]));
        }
        insert contacts;
        List<Id> parents = new List<Id>();
        for (Contact row : [SELECT AccountId FROM Contact ORDER BY AccountId]) {
            parents.add(row.AccountId);
        }
        List<Id> grouped = new List<Id>();
        for (AggregateResult row : [SELECT AccountId a FROM Contact GROUP BY AccountId ORDER BY AccountId]) {
            grouped.add((Id) row.get('a'));
        }
        String ends;
        try {
            AggregateResult row = (AggregateResult) Database.query('SELECT MIN(Id) low, MAX(Id) high FROM Account')[0];
            ends = 'min first ' + (row.get('low') == ids[0]) + ', max last ' + (row.get('high') == ids[199]);
        } catch (Exception e) {
            ends = e.getTypeName() + ' ' + e.getMessage();
        }
        System.assert(false, 'lookup ' + against(parents, ids) + ', grouped ' + against(grouped, ids) + ', ' + ends);
    }

    @IsTest static void otherPaths() {
        List<Id> ids = made();
        List<Contact> contacts = new List<Contact>();
        for (Integer i = 0; i < 200; i++) {
            contacts.add(new Contact(LastName = 'Sbs83', AccountId = ids[Math.mod(i * 77, 200)]));
        }
        insert contacts;
        Id pivot = ids[100];
        List<Id> through = new List<Id>();
        for (Contact row : [SELECT Account.Id FROM Contact ORDER BY Account.Id]) {
            through.add(row.Account.Id);
        }
        List<Id> above = new List<Id>();
        for (Contact row : [SELECT AccountId FROM Contact WHERE Account.Id > :pivot ORDER BY AccountId]) {
            above.add(row.AccountId);
        }
        List<Id> lows = new List<Id>();
        for (AggregateResult row : [SELECT MIN(Id) low FROM Account GROUP BY Name ORDER BY MIN(Id)]) {
            lows.add((Id) row.get('low'));
        }
        Integer kept = [SELECT AccountId FROM Contact GROUP BY AccountId HAVING MIN(AccountId) > :pivot].size();
        String brief = String.valueOf(pivot).left(15);
        System.assert(false, 'parent order ' + against(through, ids) + ', parent gt ' + against(above, part(ids, 101, 200))
            + ', min order ' + against(lows, ids) + ', having ' + kept
            + ', brief gt ' + against(idsOf([SELECT Id FROM Account WHERE Id > :brief ORDER BY Id]), part(ids, 101, 200))
            + ', brief ge ' + against(idsOf([SELECT Id FROM Account WHERE Id >= :brief ORDER BY Id]), part(ids, 100, 200)));
    }
}
