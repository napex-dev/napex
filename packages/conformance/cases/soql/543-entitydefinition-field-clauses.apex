// Which fields of EntityDefinition a condition, an order and a grouping take.
List<String> fields = new List<String>(EntityDefinition.SObjectType.getDescribe().fields.getMap().keySet());
fields.sort();
void attempt(String label, String soql) {
    try {
        System.debug(label + ' ' + Database.query(soql).size());
    } catch (Exception x) {
        System.debug(label + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
for (String f : fields) attempt('where ' + f, 'SELECT QualifiedApiName FROM EntityDefinition WHERE ' + f + ' != null AND QualifiedApiName = \'Account\'');
// next transaction
List<String> fields = new List<String>(EntityDefinition.SObjectType.getDescribe().fields.getMap().keySet());
fields.sort();
for (String f : fields) {
    try {
        System.debug('order ' + f + ' ' + Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName IN (\'Account\', \'Contact\') ORDER BY ' + f).size());
    } catch (Exception x) {
        System.debug('order ' + f + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
