// The shapes of a query of EntityDefinition: clauses, counts, the order of rows, and how a row reads.
void attempt(String soql) {
    try {
        List<String> names = new List<String>();
        for (SObject e : Database.query(soql)) names.add(String.valueOf(e.get('QualifiedApiName')));
        System.debug(soql + ' => ' + names.size() + ' ' + String.join(names, ' '));
    } catch (Exception x) {
        System.debug(soql + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
String base = 'SELECT QualifiedApiName FROM EntityDefinition';
String three = base + ' WHERE QualifiedApiName IN (\'Sb_Open__c\', \'Contact\', \'Account\')';
attempt(three);
attempt(three + ' ORDER BY QualifiedApiName');
attempt(three + ' ORDER BY QualifiedApiName DESC');
attempt(three + ' ORDER BY Label DESC, DeveloperName');
attempt(three + ' ORDER BY NamespacePrefix NULLS LAST, QualifiedApiName DESC');
attempt(three + ' LIMIT 2');
attempt(three + ' FOR UPDATE');
attempt(three + ' FOR VIEW');
attempt(three + ' ALL ROWS');
attempt(three + ' WITH SECURITY_ENFORCED');
attempt(three + ' WITH USER_MODE');
attempt(three + ' WITH SYSTEM_MODE');
attempt('SELECT QualifiedApiName, COUNT(Id) FROM EntityDefinition WHERE QualifiedApiName = \'Account\' GROUP BY QualifiedApiName');
attempt('SELECT COUNT(Id) FROM EntityDefinition WHERE QualifiedApiName = \'Account\'');
attempt('SELECT MAX(QualifiedApiName) FROM EntityDefinition WHERE QualifiedApiName = \'Account\'');
attempt('SELECT FIELDS(STANDARD) FROM EntityDefinition WHERE QualifiedApiName = \'Account\' LIMIT 10');
attempt('SELECT QualifiedApiName, Publisher.Name FROM EntityDefinition WHERE QualifiedApiName = \'Account\'');
attempt('SELECT QualifiedApiName, Metadata FROM EntityDefinition WHERE QualifiedApiName = \'Nothing\'');
attempt('SELECT Id FROM Account WHERE Name IN (SELECT QualifiedApiName FROM EntityDefinition)');
try {
    System.debug('count ' + Database.countQuery('SELECT COUNT() FROM EntityDefinition WHERE QualifiedApiName = \'Account\''));
} catch (Exception x) {
    System.debug('count ! ' + x.getTypeName() + ': ' + x.getMessage());
}
try {
    System.debug('locator ' + Database.getQueryLocator(three).getQuery());
} catch (Exception x) {
    System.debug('locator ! ' + x.getTypeName() + ': ' + x.getMessage());
}
Integer queries = Limits.getQueries();
Integer rows = Limits.getQueryRows();
for (EntityDefinition e : [SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName IN ('Contact', 'Account') ORDER BY QualifiedApiName]) System.debug('loop ' + e.QualifiedApiName);
System.debug('limits ' + (Limits.getQueries() - queries) + ' ' + (Limits.getQueryRows() - rows));
try {
    EntityDefinition gone = [SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName = 'Nothing'];
} catch (Exception x) {
    System.debug(x.getTypeName() + ': ' + x.getMessage());
}
EntityDefinition e = [SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName = 'Account'];
System.debug(e);
System.debug(JSON.serialize(e));
System.debug(e.Id);
System.debug(e.getPopulatedFieldsAsMap());
try {
    System.debug(e.DeveloperName);
} catch (Exception x) {
    System.debug(x.getTypeName() + ': ' + x.getMessage());
}
try {
    e.put('Label', 'x');
    System.debug(e.get('Label'));
} catch (Exception x) {
    System.debug(x.getTypeName() + ': ' + x.getMessage());
}
try {
    SObject so = e;
    update so;
} catch (Exception x) {
    System.debug(x.getTypeName() + ': ' + x.getMessage());
}
EntityDefinition d = [SELECT Id, DurableId FROM EntityDefinition WHERE QualifiedApiName = 'Account'];
System.debug(d);
System.debug(JSON.serialize(d));
