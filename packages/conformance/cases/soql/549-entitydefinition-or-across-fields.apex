// An OR across two fields of EntityDefinition.
try {
    System.debug([SELECT COUNT() FROM EntityDefinition WHERE QualifiedApiName = 'Account']);
    System.debug(Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE KeyPrefix = \'500\' OR QualifiedApiName = \'Lead\'').size());
} catch (Exception x) {
    System.debug(x.getTypeName() + ': ' + x.getMessage());
}
