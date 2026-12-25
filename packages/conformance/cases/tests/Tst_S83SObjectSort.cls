// List<SObject>.sort() on rows whose only or last difference is an Id that differs by the case of a letter.
@IsTest
private class Tst_S83SObjectSort {
    static final List<String> IDS = new List<String>{ '001000000000aBc', '001000000000Abc', '001000000000abc', '001000000000ABC', '0010000000009zz' };

    static String order(List<SObject> rows, String field) {
        rows.sort();
        List<String> out = new List<String>();
        for (SObject row : rows) out.add(String.valueOf(row.get(field)).left(15));
        return String.join(out, ' ');
    }

    @IsTest static void byIds() {
        List<SObject> own = new List<SObject>();
        List<SObject> named = new List<SObject>();
        List<SObject> lookups = new List<SObject>();
        for (String id : IDS) {
            own.add(new Account(Id = id));
            named.add(new Account(Id = id, Name = 'same'));
            lookups.add(new Contact(LastName = 'same', AccountId = id));
        }
        List<String> out = new List<String>{ 'own ' + order(own, 'Id'), 'named ' + order(named, 'Id'), 'lookup ' + order(lookups, 'AccountId') };
        System.assertEquals('', String.join(out, '\n'));
    }
}
