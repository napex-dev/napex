// Datetime literals in WHERE: UTC, an offset, milliseconds and the forms the org refuses.
insert new Account(Name = 'Sb_dtl');
System.debug([SELECT COUNT() FROM Account WHERE Name = 'Sb_dtl' AND CreatedDate >= 2020-01-01T00:00:00Z]);
System.debug([SELECT COUNT() FROM Account WHERE Name = 'Sb_dtl' AND CreatedDate < 2020-01-01T00:00:00+01:00]);
System.debug([SELECT COUNT() FROM Account WHERE Name = 'Sb_dtl' AND SystemModstamp > 2020-01-01T13:46:03.123-08:00 AND CreatedDate < 2999-12-31T23:59:59z]);
Datetime created = [SELECT CreatedDate FROM Account WHERE Name = 'Sb_dtl'].CreatedDate;
// `>=` and `<` only: the org stores CreatedDate to the second. Rows 1 to 4 are the created time itself, written in UTC, with milliseconds and with two offsets.
Integer row = 0;
for (String d : new List<String>{
    created.formatGmt('yyyy-MM-dd\'T\'HH:mm:ss\'Z\''),
    created.formatGmt('yyyy-MM-dd\'T\'HH:mm:ss.SSS\'Z\''),
    created.addHours(2).formatGmt('yyyy-MM-dd\'T\'HH:mm:ss') + '+02:00',
    created.addHours(-3).formatGmt('yyyy-MM-dd\'T\'HH:mm:ss') + '-0300',
    '2020-01-01t00:00:00z',
    '2020-01-01T00:00:00',
    '2020-01-01T00:00Z',
    '2020-13-01T00:00:00Z',
    '2020-01-01T25:00:00Z',
    '2020-01-01'
}) {
    row++;
    for (String op : new List<String>{ '>=', '<' }) {
        try {
            System.debug(row + ' ' + op + ' ' + Database.countQuery('SELECT COUNT() FROM Account WHERE Name = \'Sb_dtl\' AND CreatedDate ' + op + ' ' + d));
        } catch (Exception e) {
            System.debug(row + ' ' + op + ' ' + e.getTypeName() + ': ' + e.getMessage());
        }
    }
}
try {
    Database.countQuery('SELECT COUNT() FROM Opportunity WHERE CloseDate = 2020-01-01T00:00:00Z');
    System.debug('date field ok');
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
