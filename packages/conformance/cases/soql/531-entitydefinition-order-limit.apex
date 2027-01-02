// The order of the rows of EntityDefinition with no ORDER BY, for an IN with LIMIT or OFFSET, in three transactions.
void attempt(String condition) {
    try {
        List<String> names = new List<String>();
        for (EntityDefinition e : Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE ' + condition)) names.add(e.QualifiedApiName);
        System.debug(condition + ' => ' + names.size() + ' ' + String.join(names, ' '));
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
for (String c : new List<String>{
    'KeyPrefix IN (\'500\', \'001\', \'00Q\', \'701\') LIMIT 2',
    'QualifiedApiName IN (\'lead\', \'contact\', \'Account\') LIMIT 2',
    'Label IN (\'Price Book\', \'Product\', \'Order Product\', \'Account\') LIMIT 2',
    'KeyPrefix IN (\'500\', \'001\', \'00Q\', \'701\') LIMIT 200',
    'KeyPrefix IN (\'500\', \'001\', \'00Q\', \'701\') OFFSET 0',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') OFFSET 0'
}) attempt(c);
// next transaction
void attempt(String condition) {
    try {
        List<String> names = new List<String>();
        for (EntityDefinition e : Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE ' + condition)) names.add(e.QualifiedApiName);
        System.debug(condition + ' => ' + names.size() + ' ' + String.join(names, ' '));
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
for (String c : new List<String>{
    'KeyPrefix IN (\'500\', \'001\', \'00Q\', \'701\') LIMIT 2',
    'QualifiedApiName IN (\'lead\', \'contact\', \'Account\') LIMIT 2',
    'Label IN (\'Price Book\', \'Product\', \'Order Product\', \'Account\') LIMIT 2',
    'KeyPrefix IN (\'500\', \'001\', \'00Q\', \'701\') LIMIT 200',
    'KeyPrefix IN (\'500\', \'001\', \'00Q\', \'701\') OFFSET 0',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') OFFSET 0'
}) attempt(c);
// next transaction
void attempt(String condition) {
    try {
        List<String> names = new List<String>();
        for (EntityDefinition e : Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE ' + condition)) names.add(e.QualifiedApiName);
        System.debug(condition + ' => ' + names.size() + ' ' + String.join(names, ' '));
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
for (String c : new List<String>{
    'KeyPrefix IN (\'500\', \'001\', \'00Q\', \'701\') LIMIT 2',
    'QualifiedApiName IN (\'lead\', \'contact\', \'Account\') LIMIT 2',
    'Label IN (\'Price Book\', \'Product\', \'Order Product\', \'Account\') LIMIT 2',
    'KeyPrefix IN (\'500\', \'001\', \'00Q\', \'701\') LIMIT 200',
    'KeyPrefix IN (\'500\', \'001\', \'00Q\', \'701\') OFFSET 0',
    'QualifiedApiName IN (\'Task\', \'Sb_Private__c\', \'Sb_Open__c\', \'Account\') OFFSET 0'
}) attempt(c);
