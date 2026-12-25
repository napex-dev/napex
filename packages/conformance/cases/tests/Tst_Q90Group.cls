@IsTest
private class Tst_Q90Group {
    static List<String> groups(String query) {
        List<String> parts = new List<String>();
        for (AggregateResult r : Database.query(query)) {
            parts.add(JSON.serialize(r.getPopulatedFieldsAsMap()));
        }
        parts.sort();
        return parts;
    }

    @IsTest
    static void groupsWithoutOrderBy() {
        List<Account> accounts = new List<Account>();
        List<String> industries = new List<String>{ 'Energy', 'Banking', null, 'Retail', 'Banking', 'Apparel', null, 'Energy', 'Consulting', 'Apparel' };
        for (Integer i = 0; i < industries.size(); i++) {
            accounts.add(new Account(Name = 'g' + i, Industry = industries[i], SicDesc = Math.mod(i, 3) == 0 ? 'b' : 'a'));
        }
        insert accounts;
        List<String> out = new List<String>();
        out.add('two ' + groups('SELECT SicDesc s, Industry k, COUNT(Id) c FROM Account GROUP BY SicDesc, Industry'));
        out.add('having ' + groups('SELECT Industry k, COUNT(Id) c FROM Account GROUP BY Industry HAVING COUNT(Id) > 1'));
        out.add('limit ' + groups('SELECT Industry k, COUNT(Id) c FROM Account GROUP BY Industry LIMIT 3').size());
        System.assertEquals('', String.join(out, '\n'));
    }
}
