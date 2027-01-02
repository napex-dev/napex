// For each field of EntityDefinition, whether a standard and a custom row pass a condition on the value they read, another value and null.
List<String> fields = new List<String>(EntityDefinition.SObjectType.getDescribe().fields.getMap().keySet());
fields.sort();
fields.remove(fields.indexOf('recordtypessupported'));
fields.remove(fields.indexOf('helpsettingpagename'));
fields.remove(fields.indexOf('lastmodifiedbyid'));
fields.remove(fields.indexOf('lastmodifieddate'));
String count(String name, String condition) {
    try {
        return String.valueOf(Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName = :name AND ' + condition).size());
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
        return '!';
    }
}
for (Integer i = 0; i < Math.min(8, fields.size()); i++) {
    String f = fields[i];
    for (String name : new List<String>{ 'Account', 'Sb_Open__c' }) {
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
        if (f == 'id' || f == 'lastmodifiedbyid') other = '\'005000000000000AAA\'';
        if (f == 'lastmodifieddate') other = '2000-01-01T00:00:00Z';
        System.debug(name + ' ' + f + ' ' + (v == null ? 'null' : 'set') + ' eq=' + count(name, f + ' = ' + literal) + ' ne=' + count(name, f + ' != ' + literal) + ' other=' + count(name, f + ' = ' + other) + ' isnull=' + count(name, f + ' = null') + ' notnull=' + count(name, f + ' != null'));
    }
}
// next transaction
List<String> fields = new List<String>(EntityDefinition.SObjectType.getDescribe().fields.getMap().keySet());
fields.sort();
fields.remove(fields.indexOf('recordtypessupported'));
fields.remove(fields.indexOf('helpsettingpagename'));
fields.remove(fields.indexOf('lastmodifiedbyid'));
fields.remove(fields.indexOf('lastmodifieddate'));
String count(String name, String condition) {
    try {
        return String.valueOf(Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName = :name AND ' + condition).size());
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
        return '!';
    }
}
for (Integer i = 8; i < Math.min(16, fields.size()); i++) {
    String f = fields[i];
    for (String name : new List<String>{ 'Account', 'Sb_Open__c' }) {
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
        if (f == 'id' || f == 'lastmodifiedbyid') other = '\'005000000000000AAA\'';
        if (f == 'lastmodifieddate') other = '2000-01-01T00:00:00Z';
        System.debug(name + ' ' + f + ' ' + (v == null ? 'null' : 'set') + ' eq=' + count(name, f + ' = ' + literal) + ' ne=' + count(name, f + ' != ' + literal) + ' other=' + count(name, f + ' = ' + other) + ' isnull=' + count(name, f + ' = null') + ' notnull=' + count(name, f + ' != null'));
    }
}
// next transaction
List<String> fields = new List<String>(EntityDefinition.SObjectType.getDescribe().fields.getMap().keySet());
fields.sort();
fields.remove(fields.indexOf('recordtypessupported'));
fields.remove(fields.indexOf('helpsettingpagename'));
fields.remove(fields.indexOf('lastmodifiedbyid'));
fields.remove(fields.indexOf('lastmodifieddate'));
String count(String name, String condition) {
    try {
        return String.valueOf(Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName = :name AND ' + condition).size());
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
        return '!';
    }
}
for (Integer i = 16; i < Math.min(24, fields.size()); i++) {
    String f = fields[i];
    for (String name : new List<String>{ 'Account', 'Sb_Open__c' }) {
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
        if (f == 'id' || f == 'lastmodifiedbyid') other = '\'005000000000000AAA\'';
        if (f == 'lastmodifieddate') other = '2000-01-01T00:00:00Z';
        System.debug(name + ' ' + f + ' ' + (v == null ? 'null' : 'set') + ' eq=' + count(name, f + ' = ' + literal) + ' ne=' + count(name, f + ' != ' + literal) + ' other=' + count(name, f + ' = ' + other) + ' isnull=' + count(name, f + ' = null') + ' notnull=' + count(name, f + ' != null'));
    }
}
// next transaction
List<String> fields = new List<String>(EntityDefinition.SObjectType.getDescribe().fields.getMap().keySet());
fields.sort();
fields.remove(fields.indexOf('recordtypessupported'));
fields.remove(fields.indexOf('helpsettingpagename'));
fields.remove(fields.indexOf('lastmodifiedbyid'));
fields.remove(fields.indexOf('lastmodifieddate'));
String count(String name, String condition) {
    try {
        return String.valueOf(Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName = :name AND ' + condition).size());
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
        return '!';
    }
}
for (Integer i = 24; i < Math.min(32, fields.size()); i++) {
    String f = fields[i];
    for (String name : new List<String>{ 'Account', 'Sb_Open__c' }) {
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
        if (f == 'id' || f == 'lastmodifiedbyid') other = '\'005000000000000AAA\'';
        if (f == 'lastmodifieddate') other = '2000-01-01T00:00:00Z';
        System.debug(name + ' ' + f + ' ' + (v == null ? 'null' : 'set') + ' eq=' + count(name, f + ' = ' + literal) + ' ne=' + count(name, f + ' != ' + literal) + ' other=' + count(name, f + ' = ' + other) + ' isnull=' + count(name, f + ' = null') + ' notnull=' + count(name, f + ' != null'));
    }
}
// next transaction
List<String> fields = new List<String>(EntityDefinition.SObjectType.getDescribe().fields.getMap().keySet());
fields.sort();
fields.remove(fields.indexOf('recordtypessupported'));
fields.remove(fields.indexOf('helpsettingpagename'));
fields.remove(fields.indexOf('lastmodifiedbyid'));
fields.remove(fields.indexOf('lastmodifieddate'));
String count(String name, String condition) {
    try {
        return String.valueOf(Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName = :name AND ' + condition).size());
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
        return '!';
    }
}
for (Integer i = 32; i < Math.min(40, fields.size()); i++) {
    String f = fields[i];
    for (String name : new List<String>{ 'Account', 'Sb_Open__c' }) {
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
        if (f == 'id' || f == 'lastmodifiedbyid') other = '\'005000000000000AAA\'';
        if (f == 'lastmodifieddate') other = '2000-01-01T00:00:00Z';
        System.debug(name + ' ' + f + ' ' + (v == null ? 'null' : 'set') + ' eq=' + count(name, f + ' = ' + literal) + ' ne=' + count(name, f + ' != ' + literal) + ' other=' + count(name, f + ' = ' + other) + ' isnull=' + count(name, f + ' = null') + ' notnull=' + count(name, f + ' != null'));
    }
}
// next transaction
List<String> fields = new List<String>(EntityDefinition.SObjectType.getDescribe().fields.getMap().keySet());
fields.sort();
fields.remove(fields.indexOf('recordtypessupported'));
fields.remove(fields.indexOf('helpsettingpagename'));
fields.remove(fields.indexOf('lastmodifiedbyid'));
fields.remove(fields.indexOf('lastmodifieddate'));
String count(String name, String condition) {
    try {
        return String.valueOf(Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName = :name AND ' + condition).size());
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
        return '!';
    }
}
for (Integer i = 40; i < Math.min(48, fields.size()); i++) {
    String f = fields[i];
    for (String name : new List<String>{ 'Account', 'Sb_Open__c' }) {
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
        if (f == 'id' || f == 'lastmodifiedbyid') other = '\'005000000000000AAA\'';
        if (f == 'lastmodifieddate') other = '2000-01-01T00:00:00Z';
        System.debug(name + ' ' + f + ' ' + (v == null ? 'null' : 'set') + ' eq=' + count(name, f + ' = ' + literal) + ' ne=' + count(name, f + ' != ' + literal) + ' other=' + count(name, f + ' = ' + other) + ' isnull=' + count(name, f + ' = null') + ' notnull=' + count(name, f + ' != null'));
    }
}
// next transaction
List<String> fields = new List<String>(EntityDefinition.SObjectType.getDescribe().fields.getMap().keySet());
fields.sort();
fields.remove(fields.indexOf('recordtypessupported'));
fields.remove(fields.indexOf('helpsettingpagename'));
fields.remove(fields.indexOf('lastmodifiedbyid'));
fields.remove(fields.indexOf('lastmodifieddate'));
String count(String name, String condition) {
    try {
        return String.valueOf(Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName = :name AND ' + condition).size());
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
        return '!';
    }
}
for (Integer i = 48; i < Math.min(56, fields.size()); i++) {
    String f = fields[i];
    for (String name : new List<String>{ 'Account', 'Sb_Open__c' }) {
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
        if (f == 'id' || f == 'lastmodifiedbyid') other = '\'005000000000000AAA\'';
        if (f == 'lastmodifieddate') other = '2000-01-01T00:00:00Z';
        System.debug(name + ' ' + f + ' ' + (v == null ? 'null' : 'set') + ' eq=' + count(name, f + ' = ' + literal) + ' ne=' + count(name, f + ' != ' + literal) + ' other=' + count(name, f + ' = ' + other) + ' isnull=' + count(name, f + ' = null') + ' notnull=' + count(name, f + ' != null'));
    }
}
