// Security.stripInaccessible of AggregateResult rows (SOQL Lib's toValuesOf with stripInaccessible).
insert new List<Account>{ new Account(Name = 'Agg A', Industry = 'Energy'), new Account(Name = 'Agg B', Industry = 'Banking') };
List<AggregateResult> rows = [SELECT Industry FROM Account WHERE Name LIKE 'Agg %' GROUP BY Industry];
System.debug('rows ' + rows.size());
for (AccessType t : new List<AccessType>{ AccessType.READABLE, AccessType.CREATABLE, AccessType.UPDATABLE, AccessType.UPSERTABLE }) {
    try {
        System.debug(t + ' ' + Security.stripInaccessible(t, rows).getRecords().size());
    } catch (Exception e) {
        System.debug(t + ' ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
try {
    System.debug('loose ' + Security.stripInaccessible(AccessType.READABLE, rows, false).getRecords().size());
} catch (Exception e) {
    System.debug('loose ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    System.debug('empty ' + Security.stripInaccessible(AccessType.READABLE, new List<AggregateResult>()).getRecords().size());
} catch (Exception e) {
    System.debug('empty ' + e.getTypeName() + ': ' + e.getMessage());
}
