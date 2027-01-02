// For each field of EntityDefinition Napex fills, whether a standard, a custom and a setting row pass a condition on the value they read, another value and null.
List<String> fields = new List<String>{ 'id', 'qualifiedapiname', 'developername', 'namespaceprefix' };
String count(String name, String condition) {
    try {
        return String.valueOf(Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName = :name AND ' + condition).size());
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
        return '!';
    }
}
for (String f : fields) {
    for (String name : new List<String>{ 'Account', 'Sb_Open__c', 'Sb_Hier__c' }) {
        Object v = Database.query('SELECT ' + f + ' FROM EntityDefinition WHERE QualifiedApiName = :name')[0].get(f);
        String literal = 'null';
        String other = '\'zzz\'';
        if (v instanceof Boolean) {
            literal = String.valueOf(v);
            other = String.valueOf(!(Boolean) v);
        } else if (v instanceof Datetime) {
            literal = ((Datetime) v).formatGmt('yyyy-MM-dd\'T\'HH:mm:ss\'Z\'');
            other = '2000-01-01T00:00:00Z';
        } else if (v != null) {
            literal = '\'' + String.escapeSingleQuotes(String.valueOf(v)) + '\'';
        }
        if (f == 'id') other = '\'005000000000000AAA\'';
        System.debug(name + ' ' + f + ' ' + (v == null ? 'null' : 'set') + ' eq=' + count(name, f + ' = ' + literal) + ' ne=' + count(name, f + ' != ' + literal) + ' other=' + count(name, f + ' = ' + other) + ' isnull=' + count(name, f + ' = null') + ' notnull=' + count(name, f + ' != null'));
    }
}
// next transaction
List<String> fields = new List<String>{ 'label', 'masterlabel', 'plurallabel', 'durableid' };
String count(String name, String condition) {
    try {
        return String.valueOf(Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName = :name AND ' + condition).size());
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
        return '!';
    }
}
for (String f : fields) {
    for (String name : new List<String>{ 'Account', 'Sb_Open__c', 'Sb_Hier__c' }) {
        Object v = Database.query('SELECT ' + f + ' FROM EntityDefinition WHERE QualifiedApiName = :name')[0].get(f);
        String literal = 'null';
        String other = '\'zzz\'';
        if (v instanceof Boolean) {
            literal = String.valueOf(v);
            other = String.valueOf(!(Boolean) v);
        } else if (v instanceof Datetime) {
            literal = ((Datetime) v).formatGmt('yyyy-MM-dd\'T\'HH:mm:ss\'Z\'');
            other = '2000-01-01T00:00:00Z';
        } else if (v != null) {
            literal = '\'' + String.escapeSingleQuotes(String.valueOf(v)) + '\'';
        }
        if (f == 'id') other = '\'005000000000000AAA\'';
        System.debug(name + ' ' + f + ' ' + (v == null ? 'null' : 'set') + ' eq=' + count(name, f + ' = ' + literal) + ' ne=' + count(name, f + ' != ' + literal) + ' other=' + count(name, f + ' = ' + other) + ' isnull=' + count(name, f + ' = null') + ' notnull=' + count(name, f + ' != null'));
    }
}
// next transaction
List<String> fields = new List<String>{ 'keyprefix', 'internalsharingmodel', 'externalsharingmodel', 'deploymentstatus' };
String count(String name, String condition) {
    try {
        return String.valueOf(Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName = :name AND ' + condition).size());
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
        return '!';
    }
}
for (String f : fields) {
    for (String name : new List<String>{ 'Account', 'Sb_Open__c', 'Sb_Hier__c' }) {
        Object v = Database.query('SELECT ' + f + ' FROM EntityDefinition WHERE QualifiedApiName = :name')[0].get(f);
        String literal = 'null';
        String other = '\'zzz\'';
        if (v instanceof Boolean) {
            literal = String.valueOf(v);
            other = String.valueOf(!(Boolean) v);
        } else if (v instanceof Datetime) {
            literal = ((Datetime) v).formatGmt('yyyy-MM-dd\'T\'HH:mm:ss\'Z\'');
            other = '2000-01-01T00:00:00Z';
        } else if (v != null) {
            literal = '\'' + String.escapeSingleQuotes(String.valueOf(v)) + '\'';
        }
        if (f == 'id') other = '\'005000000000000AAA\'';
        System.debug(name + ' ' + f + ' ' + (v == null ? 'null' : 'set') + ' eq=' + count(name, f + ' = ' + literal) + ' ne=' + count(name, f + ' != ' + literal) + ' other=' + count(name, f + ' = ' + other) + ' isnull=' + count(name, f + ' = null') + ' notnull=' + count(name, f + ' != null'));
    }
}
// next transaction
List<String> fields = new List<String>{ 'iscustomsetting' };
String count(String name, String condition) {
    try {
        return String.valueOf(Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName = :name AND ' + condition).size());
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
        return '!';
    }
}
for (String f : fields) {
    for (String name : new List<String>{ 'Account', 'Sb_Open__c', 'Sb_Hier__c' }) {
        Object v = Database.query('SELECT ' + f + ' FROM EntityDefinition WHERE QualifiedApiName = :name')[0].get(f);
        String literal = 'null';
        String other = '\'zzz\'';
        if (v instanceof Boolean) {
            literal = String.valueOf(v);
            other = String.valueOf(!(Boolean) v);
        } else if (v instanceof Datetime) {
            literal = ((Datetime) v).formatGmt('yyyy-MM-dd\'T\'HH:mm:ss\'Z\'');
            other = '2000-01-01T00:00:00Z';
        } else if (v != null) {
            literal = '\'' + String.escapeSingleQuotes(String.valueOf(v)) + '\'';
        }
        if (f == 'id') other = '\'005000000000000AAA\'';
        System.debug(name + ' ' + f + ' ' + (v == null ? 'null' : 'set') + ' eq=' + count(name, f + ' = ' + literal) + ' ne=' + count(name, f + ' != ' + literal) + ' other=' + count(name, f + ' = ' + other) + ' isnull=' + count(name, f + ' = null') + ' notnull=' + count(name, f + ' != null'));
    }
}
