// Pairs whose sides go through different lookups: Kin__r beside Kin__r.Kin__r (rows as in soql/581), then Contact through Account and ReportsTo, where the letters name which of the two a row has and how it is filled (spec #418).
Sb_Prior__c g1 = new Sb_Prior__c(Name = 'g1', Flag__c = true, Text__c = 'x1', Amount__c = 5, Multi__c = 'Red');
Sb_Prior__c g0 = new Sb_Prior__c(Name = 'g0');
insert new List<Sb_Prior__c>{ g1, g0 };
Sb_Prior__c p0 = new Sb_Prior__c(Name = 'p0');
Sb_Prior__c p1 = new Sb_Prior__c(Name = 'p1', Flag__c = true, Text__c = 'x1', Amount__c = 5, Multi__c = 'Red', Kin__c = g1.Id);
Sb_Prior__c p2 = new Sb_Prior__c(Name = 'p2', Kin__c = g0.Id);
insert new List<Sb_Prior__c>{ p0, p1, p2 };
insert new List<Sb_Prior__c>{ new Sb_Prior__c(Name = 'n'), new Sb_Prior__c(Name = 'b', Kin__c = p0.Id), new Sb_Prior__c(Name = 'f', Kin__c = p1.Id), new Sb_Prior__c(Name = 'g', Kin__c = p2.Id) };
// next transaction
String ask(String cond, Id gid) {
    Boolean nb = null;
    String ns = null;
    List<Boolean> bl = new List<Boolean>{ null };
    List<String> lw = new List<String>{ 'x1', null };
    List<Id> idl = new List<Id>{ gid, null };
    try {
        String found = '';
        for (SObject r : Database.query('SELECT Name FROM Sb_Prior__c WHERE Name IN (\'n\', \'b\', \'f\', \'g\') AND (' + cond + ') ORDER BY Name')) found += (String) r.get('Name');
        return found;
    } catch (Exception e) {
        return '!' + e.getTypeName() + ' ' + e.getMessage().replace('\n', ' ');
    }
}
String text(List<String> c, String spec) {
    Boolean whole = spec.startsWith('~');
    String s = whole ? spec.substring(1) : spec;
    String op = s.contains('&') ? '&' : s.contains('|') ? '|' : null;
    if (op == null) return c[Integer.valueOf(s)];
    List<String> ij = s.split(op == '&' ? '&' : '\\|');
    String joined = c[Integer.valueOf(ij[0])] + (op == '&' ? ' AND ' : ' OR ') + c[Integer.valueOf(ij[1])];
    return whole ? '(NOT (' + joined + '))' : joined;
}
Id gid = [SELECT Id FROM Sb_Prior__c WHERE Name = 'g1' LIMIT 1].Id;
List<String> c = new List<String>{
    'Kin__r.Flag__c = false',
    '(NOT Kin__r.Flag__c = false)',
    'Kin__r.Flag__c = true',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    'Kin__r.Kin__r.Flag__c = false',
    '(NOT Kin__r.Kin__r.Flag__c = false)',
    'Kin__r.Kin__r.Flag__c = true',
    '(NOT Kin__r.Kin__r.Flag__c = true)',
    'Kin__r.Kin__r.Flag__c != null',
    '(NOT Kin__r.Kin__r.Flag__c != null)',
    'Kin__r.Kin__r.Text__c LIKE \'x%\'',
    '(NOT Kin__r.Kin__r.Text__c LIKE \'x%\')',
    'Kin__r.Kin__r.Text__c LIKE :ns',
    '(NOT Kin__r.Kin__r.Text__c LIKE :ns)',
    'Kin__r.Kin__r.Text__c = null',
    '(NOT Kin__r.Kin__r.Text__c = null)',
    'Kin__r.Kin__r.Text__c != \'x1\'',
    '(NOT Kin__r.Kin__r.Text__c != \'x1\')',
    'Kin__r.Kin__r.Text__c IN :lw',
    '(NOT Kin__r.Kin__r.Text__c IN :lw)',
    'Kin__r.Kin__r.Multi__c INCLUDES (\'Red\')',
    '(NOT Kin__r.Kin__r.Multi__c INCLUDES (\'Red\'))',
    'Kin__r.Kin__r.Multi__c EXCLUDES (\'Red\')',
    '(NOT Kin__r.Kin__r.Multi__c EXCLUDES (\'Red\'))'
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '0&20', '0|20', '0&21', '0|21', '0&22', '0|22', '0&23', '0|23', '0&24', '0|24', '0&25', '0|25', '0&26', '0|26', '0&27', '0|27', '0&28', '0|28', '0&29', '0|29', '0&30', '0|30', '0&31', '0|31', '0&32', '0|32', '0&33', '0|33', '0&34', '0|34', '0&35', '0|35', '0&36', '0|36', '0&37', '0|37', '0&38', '0|38', '0&39', '0|39', '1&20', '1|20', '1&21', '1|21', '1&22', '1|22', '1&23', '1|23', '1&24', '1|24', '1&25', '1|25', '1&26', '1|26', '1&27', '1|27', '1&28', '1|28', '1&29', '1|29', '1&30', '1|30', '1&31', '1|31', '1&32', '1|32', '1&33', '1|33', '1&34', '1|34', '1&35', '1|35', '1&36', '1|36', '1&37', '1|37', '1&38', '1|38', '1&39', '1|39', '2&20', '2|20', '2&21', '2|21', '2&22', '2|22', '2&23', '2|23', '2&24', '2|24', '2&25', '2|25', '2&26', '2|26', '2&27' }) {
    line += spec + '=' + ask(text(c, spec), gid) + ' ';
    if (Math.mod(++n, 10) == 0) {
        System.debug(line);
        line = '';
    }
}
if (line != '') System.debug(line);
// next transaction
String ask(String cond, Id gid) {
    Boolean nb = null;
    String ns = null;
    List<Boolean> bl = new List<Boolean>{ null };
    List<String> lw = new List<String>{ 'x1', null };
    List<Id> idl = new List<Id>{ gid, null };
    try {
        String found = '';
        for (SObject r : Database.query('SELECT Name FROM Sb_Prior__c WHERE Name IN (\'n\', \'b\', \'f\', \'g\') AND (' + cond + ') ORDER BY Name')) found += (String) r.get('Name');
        return found;
    } catch (Exception e) {
        return '!' + e.getTypeName() + ' ' + e.getMessage().replace('\n', ' ');
    }
}
String text(List<String> c, String spec) {
    Boolean whole = spec.startsWith('~');
    String s = whole ? spec.substring(1) : spec;
    String op = s.contains('&') ? '&' : s.contains('|') ? '|' : null;
    if (op == null) return c[Integer.valueOf(s)];
    List<String> ij = s.split(op == '&' ? '&' : '\\|');
    String joined = c[Integer.valueOf(ij[0])] + (op == '&' ? ' AND ' : ' OR ') + c[Integer.valueOf(ij[1])];
    return whole ? '(NOT (' + joined + '))' : joined;
}
Id gid = [SELECT Id FROM Sb_Prior__c WHERE Name = 'g1' LIMIT 1].Id;
List<String> c = new List<String>{
    '',
    '',
    'Kin__r.Flag__c = true',
    '(NOT Kin__r.Flag__c = true)',
    'Kin__r.Flag__c != null',
    '(NOT Kin__r.Flag__c != null)',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    'Kin__r.Kin__r.Flag__c = false',
    '(NOT Kin__r.Kin__r.Flag__c = false)',
    'Kin__r.Kin__r.Flag__c = true',
    '(NOT Kin__r.Kin__r.Flag__c = true)',
    'Kin__r.Kin__r.Flag__c != null',
    '(NOT Kin__r.Kin__r.Flag__c != null)',
    'Kin__r.Kin__r.Text__c LIKE \'x%\'',
    '(NOT Kin__r.Kin__r.Text__c LIKE \'x%\')',
    'Kin__r.Kin__r.Text__c LIKE :ns',
    '(NOT Kin__r.Kin__r.Text__c LIKE :ns)',
    'Kin__r.Kin__r.Text__c = null',
    '(NOT Kin__r.Kin__r.Text__c = null)',
    'Kin__r.Kin__r.Text__c != \'x1\'',
    '(NOT Kin__r.Kin__r.Text__c != \'x1\')',
    'Kin__r.Kin__r.Text__c IN :lw',
    '(NOT Kin__r.Kin__r.Text__c IN :lw)',
    'Kin__r.Kin__r.Multi__c INCLUDES (\'Red\')',
    '(NOT Kin__r.Kin__r.Multi__c INCLUDES (\'Red\'))',
    'Kin__r.Kin__r.Multi__c EXCLUDES (\'Red\')',
    '(NOT Kin__r.Kin__r.Multi__c EXCLUDES (\'Red\'))'
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '2|27', '2&28', '2|28', '2&29', '2|29', '2&30', '2|30', '2&31', '2|31', '2&32', '2|32', '2&33', '2|33', '2&34', '2|34', '2&35', '2|35', '2&36', '2|36', '2&37', '2|37', '2&38', '2|38', '2&39', '2|39', '3&20', '3|20', '3&21', '3|21', '3&22', '3|22', '3&23', '3|23', '3&24', '3|24', '3&25', '3|25', '3&26', '3|26', '3&27', '3|27', '3&28', '3|28', '3&29', '3|29', '3&30', '3|30', '3&31', '3|31', '3&32', '3|32', '3&33', '3|33', '3&34', '3|34', '3&35', '3|35', '3&36', '3|36', '3&37', '3|37', '3&38', '3|38', '3&39', '3|39', '4&20', '4|20', '4&22', '4|22', '4&24', '4|24', '4&26', '4|26', '4&28', '4|28', '4&30', '4|30', '4&32', '4|32', '4&34', '4|34', '4&36', '4|36', '4&38', '4|38', '5&21', '5|21', '5&23', '5|23', '5&25', '5|25', '5&27', '5|27', '5&29', '5|29' }) {
    line += spec + '=' + ask(text(c, spec), gid) + ' ';
    if (Math.mod(++n, 10) == 0) {
        System.debug(line);
        line = '';
    }
}
if (line != '') System.debug(line);
// next transaction
String ask(String cond, Id gid) {
    Boolean nb = null;
    String ns = null;
    List<Boolean> bl = new List<Boolean>{ null };
    List<String> lw = new List<String>{ 'x1', null };
    List<Id> idl = new List<Id>{ gid, null };
    try {
        String found = '';
        for (SObject r : Database.query('SELECT Name FROM Sb_Prior__c WHERE Name IN (\'n\', \'b\', \'f\', \'g\') AND (' + cond + ') ORDER BY Name')) found += (String) r.get('Name');
        return found;
    } catch (Exception e) {
        return '!' + e.getTypeName() + ' ' + e.getMessage().replace('\n', ' ');
    }
}
String text(List<String> c, String spec) {
    Boolean whole = spec.startsWith('~');
    String s = whole ? spec.substring(1) : spec;
    String op = s.contains('&') ? '&' : s.contains('|') ? '|' : null;
    if (op == null) return c[Integer.valueOf(s)];
    List<String> ij = s.split(op == '&' ? '&' : '\\|');
    String joined = c[Integer.valueOf(ij[0])] + (op == '&' ? ' AND ' : ' OR ') + c[Integer.valueOf(ij[1])];
    return whole ? '(NOT (' + joined + '))' : joined;
}
Id gid = [SELECT Id FROM Sb_Prior__c WHERE Name = 'g1' LIMIT 1].Id;
List<String> c = new List<String>{
    '',
    '',
    '',
    '',
    '',
    '(NOT Kin__r.Flag__c != null)',
    'Kin__r.Text__c LIKE \'x%\'',
    '(NOT Kin__r.Text__c LIKE \'x%\')',
    'Kin__r.Text__c LIKE :ns',
    '(NOT Kin__r.Text__c LIKE :ns)',
    'Kin__r.Text__c = null',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    'Kin__r.Kin__r.Flag__c = false',
    '(NOT Kin__r.Kin__r.Flag__c = false)',
    'Kin__r.Kin__r.Flag__c = true',
    '(NOT Kin__r.Kin__r.Flag__c = true)',
    'Kin__r.Kin__r.Flag__c != null',
    '(NOT Kin__r.Kin__r.Flag__c != null)',
    'Kin__r.Kin__r.Text__c LIKE \'x%\'',
    '(NOT Kin__r.Kin__r.Text__c LIKE \'x%\')',
    'Kin__r.Kin__r.Text__c LIKE :ns',
    '(NOT Kin__r.Kin__r.Text__c LIKE :ns)',
    'Kin__r.Kin__r.Text__c = null',
    '(NOT Kin__r.Kin__r.Text__c = null)',
    'Kin__r.Kin__r.Text__c != \'x1\'',
    '(NOT Kin__r.Kin__r.Text__c != \'x1\')',
    'Kin__r.Kin__r.Text__c IN :lw',
    '(NOT Kin__r.Kin__r.Text__c IN :lw)',
    'Kin__r.Kin__r.Multi__c INCLUDES (\'Red\')',
    '(NOT Kin__r.Kin__r.Multi__c INCLUDES (\'Red\'))',
    'Kin__r.Kin__r.Multi__c EXCLUDES (\'Red\')',
    '(NOT Kin__r.Kin__r.Multi__c EXCLUDES (\'Red\'))'
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '5&31', '5|31', '5&33', '5|33', '5&35', '5|35', '5&37', '5|37', '5&39', '5|39', '6&20', '6|20', '6&22', '6|22', '6&24', '6|24', '6&26', '6|26', '6&28', '6|28', '6&30', '6|30', '6&32', '6|32', '6&34', '6|34', '6&36', '6|36', '6&38', '6|38', '7&21', '7|21', '7&23', '7|23', '7&25', '7|25', '7&27', '7|27', '7&29', '7|29', '7&31', '7|31', '7&33', '7|33', '7&35', '7|35', '7&37', '7|37', '7&39', '7|39', '8&20', '8|20', '8&22', '8|22', '8&24', '8|24', '8&26', '8|26', '8&28', '8|28', '8&30', '8|30', '8&32', '8|32', '8&34', '8|34', '8&36', '8|36', '8&38', '8|38', '9&21', '9|21', '9&23', '9|23', '9&25', '9|25', '9&27', '9|27', '9&29', '9|29', '9&31', '9|31', '9&33', '9|33', '9&35', '9|35', '9&37', '9|37', '9&39', '9|39', '10&20', '10|20', '10&22', '10|22', '10&24' }) {
    line += spec + '=' + ask(text(c, spec), gid) + ' ';
    if (Math.mod(++n, 10) == 0) {
        System.debug(line);
        line = '';
    }
}
if (line != '') System.debug(line);
// next transaction
String ask(String cond, Id gid) {
    Boolean nb = null;
    String ns = null;
    List<Boolean> bl = new List<Boolean>{ null };
    List<String> lw = new List<String>{ 'x1', null };
    List<Id> idl = new List<Id>{ gid, null };
    try {
        String found = '';
        for (SObject r : Database.query('SELECT Name FROM Sb_Prior__c WHERE Name IN (\'n\', \'b\', \'f\', \'g\') AND (' + cond + ') ORDER BY Name')) found += (String) r.get('Name');
        return found;
    } catch (Exception e) {
        return '!' + e.getTypeName() + ' ' + e.getMessage().replace('\n', ' ');
    }
}
String text(List<String> c, String spec) {
    Boolean whole = spec.startsWith('~');
    String s = whole ? spec.substring(1) : spec;
    String op = s.contains('&') ? '&' : s.contains('|') ? '|' : null;
    if (op == null) return c[Integer.valueOf(s)];
    List<String> ij = s.split(op == '&' ? '&' : '\\|');
    String joined = c[Integer.valueOf(ij[0])] + (op == '&' ? ' AND ' : ' OR ') + c[Integer.valueOf(ij[1])];
    return whole ? '(NOT (' + joined + '))' : joined;
}
Id gid = [SELECT Id FROM Sb_Prior__c WHERE Name = 'g1' LIMIT 1].Id;
List<String> c = new List<String>{
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    'Kin__r.Text__c = null',
    '(NOT Kin__r.Text__c = null)',
    'Kin__r.Text__c != \'x1\'',
    '(NOT Kin__r.Text__c != \'x1\')',
    'Kin__r.Text__c IN :lw',
    '',
    '',
    '',
    '',
    '',
    'Kin__r.Kin__r.Flag__c = false',
    '(NOT Kin__r.Kin__r.Flag__c = false)',
    'Kin__r.Kin__r.Flag__c = true',
    '(NOT Kin__r.Kin__r.Flag__c = true)',
    'Kin__r.Kin__r.Flag__c != null',
    '(NOT Kin__r.Kin__r.Flag__c != null)',
    'Kin__r.Kin__r.Text__c LIKE \'x%\'',
    '(NOT Kin__r.Kin__r.Text__c LIKE \'x%\')',
    'Kin__r.Kin__r.Text__c LIKE :ns',
    '(NOT Kin__r.Kin__r.Text__c LIKE :ns)',
    'Kin__r.Kin__r.Text__c = null',
    '(NOT Kin__r.Kin__r.Text__c = null)',
    'Kin__r.Kin__r.Text__c != \'x1\'',
    '(NOT Kin__r.Kin__r.Text__c != \'x1\')',
    'Kin__r.Kin__r.Text__c IN :lw',
    '(NOT Kin__r.Kin__r.Text__c IN :lw)',
    'Kin__r.Kin__r.Multi__c INCLUDES (\'Red\')',
    '(NOT Kin__r.Kin__r.Multi__c INCLUDES (\'Red\'))',
    'Kin__r.Kin__r.Multi__c EXCLUDES (\'Red\')',
    '(NOT Kin__r.Kin__r.Multi__c EXCLUDES (\'Red\'))'
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '10|24', '10&26', '10|26', '10&28', '10|28', '10&30', '10|30', '10&32', '10|32', '10&34', '10|34', '10&36', '10|36', '10&38', '10|38', '11&21', '11|21', '11&23', '11|23', '11&25', '11|25', '11&27', '11|27', '11&29', '11|29', '11&31', '11|31', '11&33', '11|33', '11&35', '11|35', '11&37', '11|37', '11&39', '11|39', '12&20', '12|20', '12&22', '12|22', '12&24', '12|24', '12&26', '12|26', '12&28', '12|28', '12&30', '12|30', '12&32', '12|32', '12&34', '12|34', '12&36', '12|36', '12&38', '12|38', '13&21', '13|21', '13&23', '13|23', '13&25', '13|25', '13&27', '13|27', '13&29', '13|29', '13&31', '13|31', '13&33', '13|33', '13&35', '13|35', '13&37', '13|37', '13&39', '13|39', '14&20', '14|20', '14&22', '14|22', '14&24', '14|24', '14&26', '14|26', '14&28', '14|28', '14&30', '14|30', '14&32', '14|32', '14&34', '14|34', '14&36', '14|36', '14&38', '14|38' }) {
    line += spec + '=' + ask(text(c, spec), gid) + ' ';
    if (Math.mod(++n, 10) == 0) {
        System.debug(line);
        line = '';
    }
}
if (line != '') System.debug(line);
// next transaction
String ask(String cond, Id gid) {
    Boolean nb = null;
    String ns = null;
    List<Boolean> bl = new List<Boolean>{ null };
    List<String> lw = new List<String>{ 'x1', null };
    List<Id> idl = new List<Id>{ gid, null };
    try {
        String found = '';
        for (SObject r : Database.query('SELECT Name FROM Sb_Prior__c WHERE Name IN (\'n\', \'b\', \'f\', \'g\') AND (' + cond + ') ORDER BY Name')) found += (String) r.get('Name');
        return found;
    } catch (Exception e) {
        return '!' + e.getTypeName() + ' ' + e.getMessage().replace('\n', ' ');
    }
}
String text(List<String> c, String spec) {
    Boolean whole = spec.startsWith('~');
    String s = whole ? spec.substring(1) : spec;
    String op = s.contains('&') ? '&' : s.contains('|') ? '|' : null;
    if (op == null) return c[Integer.valueOf(s)];
    List<String> ij = s.split(op == '&' ? '&' : '\\|');
    String joined = c[Integer.valueOf(ij[0])] + (op == '&' ? ' AND ' : ' OR ') + c[Integer.valueOf(ij[1])];
    return whole ? '(NOT (' + joined + '))' : joined;
}
Id gid = [SELECT Id FROM Sb_Prior__c WHERE Name = 'g1' LIMIT 1].Id;
List<String> c = new List<String>{
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '(NOT Kin__r.Text__c IN :lw)',
    'Kin__r.Multi__c INCLUDES (\'Red\')',
    '(NOT Kin__r.Multi__c INCLUDES (\'Red\'))',
    'Kin__r.Multi__c EXCLUDES (\'Red\')',
    '(NOT Kin__r.Multi__c EXCLUDES (\'Red\'))',
    'Kin__r.Kin__r.Flag__c = false',
    '(NOT Kin__r.Kin__r.Flag__c = false)',
    'Kin__r.Kin__r.Flag__c = true',
    '(NOT Kin__r.Kin__r.Flag__c = true)',
    'Kin__r.Kin__r.Flag__c != null',
    '(NOT Kin__r.Kin__r.Flag__c != null)',
    'Kin__r.Kin__r.Text__c LIKE \'x%\'',
    '(NOT Kin__r.Kin__r.Text__c LIKE \'x%\')',
    'Kin__r.Kin__r.Text__c LIKE :ns',
    '(NOT Kin__r.Kin__r.Text__c LIKE :ns)',
    'Kin__r.Kin__r.Text__c = null',
    '(NOT Kin__r.Kin__r.Text__c = null)',
    'Kin__r.Kin__r.Text__c != \'x1\'',
    '(NOT Kin__r.Kin__r.Text__c != \'x1\')',
    'Kin__r.Kin__r.Text__c IN :lw',
    '(NOT Kin__r.Kin__r.Text__c IN :lw)',
    'Kin__r.Kin__r.Multi__c INCLUDES (\'Red\')',
    '(NOT Kin__r.Kin__r.Multi__c INCLUDES (\'Red\'))',
    'Kin__r.Kin__r.Multi__c EXCLUDES (\'Red\')',
    '(NOT Kin__r.Kin__r.Multi__c EXCLUDES (\'Red\'))'
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '15&21', '15|21', '15&23', '15|23', '15&25', '15|25', '15&27', '15|27', '15&29', '15|29', '15&31', '15|31', '15&33', '15|33', '15&35', '15|35', '15&37', '15|37', '15&39', '15|39', '16&20', '16|20', '16&22', '16|22', '16&24', '16|24', '16&26', '16|26', '16&28', '16|28', '16&30', '16|30', '16&32', '16|32', '16&34', '16|34', '16&36', '16|36', '16&38', '16|38', '17&21', '17|21', '17&23', '17|23', '17&25', '17|25', '17&27', '17|27', '17&29', '17|29', '17&31', '17|31', '17&33', '17|33', '17&35', '17|35', '17&37', '17|37', '17&39', '17|39', '18&20', '18|20', '18&22', '18|22', '18&24', '18|24', '18&26', '18|26', '18&28', '18|28', '18&30', '18|30', '18&32', '18|32', '18&34', '18|34', '18&36', '18|36', '18&38', '18|38', '19&21', '19|21', '19&23', '19|23', '19&25', '19|25', '19&27', '19|27', '19&29', '19|29', '19&31', '19|31', '19&33', '19|33', '19&35' }) {
    line += spec + '=' + ask(text(c, spec), gid) + ' ';
    if (Math.mod(++n, 10) == 0) {
        System.debug(line);
        line = '';
    }
}
if (line != '') System.debug(line);
// next transaction
String ask(String cond, Id gid) {
    Boolean nb = null;
    String ns = null;
    List<Boolean> bl = new List<Boolean>{ null };
    List<String> lw = new List<String>{ 'x1', null };
    List<Id> idl = new List<Id>{ gid, null };
    try {
        String found = '';
        for (SObject r : Database.query('SELECT Name FROM Sb_Prior__c WHERE Name IN (\'n\', \'b\', \'f\', \'g\') AND (' + cond + ') ORDER BY Name')) found += (String) r.get('Name');
        return found;
    } catch (Exception e) {
        return '!' + e.getTypeName() + ' ' + e.getMessage().replace('\n', ' ');
    }
}
String text(List<String> c, String spec) {
    Boolean whole = spec.startsWith('~');
    String s = whole ? spec.substring(1) : spec;
    String op = s.contains('&') ? '&' : s.contains('|') ? '|' : null;
    if (op == null) return c[Integer.valueOf(s)];
    List<String> ij = s.split(op == '&' ? '&' : '\\|');
    String joined = c[Integer.valueOf(ij[0])] + (op == '&' ? ' AND ' : ' OR ') + c[Integer.valueOf(ij[1])];
    return whole ? '(NOT (' + joined + '))' : joined;
}
Id gid = [SELECT Id FROM Sb_Prior__c WHERE Name = 'g1' LIMIT 1].Id;
List<String> c = new List<String>{
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '(NOT Kin__r.Multi__c EXCLUDES (\'Red\'))',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '(NOT Kin__r.Kin__r.Text__c IN :lw)',
    '',
    '(NOT Kin__r.Kin__r.Multi__c INCLUDES (\'Red\'))',
    '',
    '(NOT Kin__r.Kin__r.Multi__c EXCLUDES (\'Red\'))'
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '19|35', '19&37', '19|37', '19&39', '19|39' }) {
    line += spec + '=' + ask(text(c, spec), gid) + ' ';
    if (Math.mod(++n, 10) == 0) {
        System.debug(line);
        line = '';
    }
}
if (line != '') System.debug(line);
// next transaction
delete [SELECT Id FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g')];
delete [SELECT Id FROM Sb_Prior__c WHERE Name IN ('p0', 'p1', 'p2')];
delete [SELECT Id FROM Sb_Prior__c WHERE Name IN ('g0', 'g1')];
Account a0 = new Account(Name = 'Sbq0');
Account a1 = new Account(Name = 'Sbq1', Site = 'x1');
insert new List<Account>{ a0, a1 };
Contact m0 = new Contact(LastName = 'Sbqm0');
Contact m1 = new Contact(LastName = 'Sbqm1', Title = 'x1');
insert new List<Contact>{ m0, m1 };
List<Contact> made = new List<Contact>();
Map<String, List<Id>> rows = new Map<String, List<Id>>{ 'n' => new List<Id>{ null, null }, 'a' => new List<Id>{ a0.Id, null }, 'c' => new List<Id>{ a1.Id, null }, 'r' => new List<Id>{ null, m0.Id }, 's' => new List<Id>{ null, m1.Id }, 'e' => new List<Id>{ a0.Id, m0.Id }, 'f' => new List<Id>{ a1.Id, m1.Id }, 'x' => new List<Id>{ a0.Id, m1.Id }, 'y' => new List<Id>{ a1.Id, m0.Id } };
for (String k : rows.keySet()) made.add(new Contact(LastName = 'Sbqc', FirstName = k, AccountId = rows.get(k)[0], ReportsToId = rows.get(k)[1]));
insert made;
// next transaction
String ask(String cond, Id gid) {
    String ns = null;
    List<String> lw = new List<String>{ 'x1', null };
    try {
        String found = '';
        for (SObject r : Database.query('SELECT FirstName FROM Contact WHERE LastName = \'Sbqc\' AND (' + cond + ') ORDER BY FirstName')) found += (String) r.get('FirstName');
        return found;
    } catch (Exception e) {
        return '!' + e.getTypeName() + ' ' + e.getMessage().replace('\n', ' ');
    }
}
String text(List<String> c, String spec) {
    Boolean whole = spec.startsWith('~');
    String s = whole ? spec.substring(1) : spec;
    String op = s.contains('&') ? '&' : s.contains('|') ? '|' : null;
    if (op == null) return c[Integer.valueOf(s)];
    List<String> ij = s.split(op == '&' ? '&' : '\\|');
    String joined = c[Integer.valueOf(ij[0])] + (op == '&' ? ' AND ' : ' OR ') + c[Integer.valueOf(ij[1])];
    return whole ? '(NOT (' + joined + '))' : joined;
}
Id gid = null;
List<String> c = new List<String>{
    'Account.Site = null',
    '(NOT Account.Site = null)',
    'Account.Site != null',
    '(NOT Account.Site != null)',
    'Account.Site LIKE \'x%\'',
    '(NOT Account.Site LIKE \'x%\')',
    'Account.Site LIKE :ns',
    '(NOT Account.Site LIKE :ns)',
    'Account.Site != \'x1\'',
    '(NOT Account.Site != \'x1\')',
    'Account.Site = \'x1\'',
    '(NOT Account.Site = \'x1\')',
    'Account.Site IN :lw',
    '(NOT Account.Site IN :lw)',
    'ReportsTo.Title = null',
    '(NOT ReportsTo.Title = null)',
    'ReportsTo.Title != null',
    '(NOT ReportsTo.Title != null)',
    'ReportsTo.Title LIKE \'x%\'',
    '(NOT ReportsTo.Title LIKE \'x%\')',
    'ReportsTo.Title LIKE :ns',
    '(NOT ReportsTo.Title LIKE :ns)',
    'ReportsTo.Title != \'x1\'',
    '(NOT ReportsTo.Title != \'x1\')',
    'ReportsTo.Title IN :lw',
    '(NOT ReportsTo.Title IN :lw)',
    'ReportsTo.IsDeleted = false',
    '(NOT ReportsTo.IsDeleted = false)',
    'ReportsTo.IsDeleted = true',
    '(NOT ReportsTo.IsDeleted = true)',
    'ReportsTo.IsDeleted != null',
    '(NOT ReportsTo.IsDeleted != null)'
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31', '0&14', '0|14', '0&15', '0|15', '0&16', '0|16', '0&17', '0|17', '0&18', '0|18', '0&19', '0|19', '0&20', '0|20', '0&21', '0|21', '0&22', '0|22', '0&23', '0|23', '0&24', '0|24', '0&25', '0|25', '0&26', '0|26', '0&27', '0|27', '0&28', '0|28', '0&29', '0|29', '0&30', '0|30', '0&31', '0|31', '1&14', '1|14', '1&15', '1|15', '1&16', '1|16', '1&17', '1|17', '1&18', '1|18', '1&19', '1|19', '1&20', '1|20', '1&21', '1|21', '1&22', '1|22', '1&23', '1|23', '1&24', '1|24', '1&25', '1|25', '1&26', '1|26', '1&27' }) {
    line += spec + '=' + ask(text(c, spec), gid) + ' ';
    if (Math.mod(++n, 8) == 0) {
        System.debug(line);
        line = '';
    }
}
if (line != '') System.debug(line);
// next transaction
String ask(String cond, Id gid) {
    String ns = null;
    List<String> lw = new List<String>{ 'x1', null };
    try {
        String found = '';
        for (SObject r : Database.query('SELECT FirstName FROM Contact WHERE LastName = \'Sbqc\' AND (' + cond + ') ORDER BY FirstName')) found += (String) r.get('FirstName');
        return found;
    } catch (Exception e) {
        return '!' + e.getTypeName() + ' ' + e.getMessage().replace('\n', ' ');
    }
}
String text(List<String> c, String spec) {
    Boolean whole = spec.startsWith('~');
    String s = whole ? spec.substring(1) : spec;
    String op = s.contains('&') ? '&' : s.contains('|') ? '|' : null;
    if (op == null) return c[Integer.valueOf(s)];
    List<String> ij = s.split(op == '&' ? '&' : '\\|');
    String joined = c[Integer.valueOf(ij[0])] + (op == '&' ? ' AND ' : ' OR ') + c[Integer.valueOf(ij[1])];
    return whole ? '(NOT (' + joined + '))' : joined;
}
Id gid = null;
List<String> c = new List<String>{
    '',
    '(NOT Account.Site = null)',
    'Account.Site != null',
    '(NOT Account.Site != null)',
    'Account.Site LIKE \'x%\'',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    'ReportsTo.Title = null',
    '(NOT ReportsTo.Title = null)',
    'ReportsTo.Title != null',
    '(NOT ReportsTo.Title != null)',
    'ReportsTo.Title LIKE \'x%\'',
    '(NOT ReportsTo.Title LIKE \'x%\')',
    'ReportsTo.Title LIKE :ns',
    '(NOT ReportsTo.Title LIKE :ns)',
    'ReportsTo.Title != \'x1\'',
    '(NOT ReportsTo.Title != \'x1\')',
    'ReportsTo.Title IN :lw',
    '(NOT ReportsTo.Title IN :lw)',
    'ReportsTo.IsDeleted = false',
    '(NOT ReportsTo.IsDeleted = false)',
    'ReportsTo.IsDeleted = true',
    '(NOT ReportsTo.IsDeleted = true)',
    'ReportsTo.IsDeleted != null',
    '(NOT ReportsTo.IsDeleted != null)'
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '1|27', '1&28', '1|28', '1&29', '1|29', '1&30', '1|30', '1&31', '1|31', '2&14', '2|14', '2&15', '2|15', '2&16', '2|16', '2&17', '2|17', '2&18', '2|18', '2&19', '2|19', '2&20', '2|20', '2&21', '2|21', '2&22', '2|22', '2&23', '2|23', '2&24', '2|24', '2&25', '2|25', '2&26', '2|26', '2&27', '2|27', '2&28', '2|28', '2&29', '2|29', '2&30', '2|30', '2&31', '2|31', '3&14', '3|14', '3&15', '3|15', '3&16', '3|16', '3&17', '3|17', '3&18', '3|18', '3&19', '3|19', '3&20', '3|20', '3&21', '3|21', '3&22', '3|22', '3&23', '3|23', '3&24', '3|24', '3&25', '3|25', '3&26', '3|26', '3&27', '3|27', '3&28', '3|28', '3&29', '3|29', '3&30', '3|30', '3&31', '3|31', '4&14', '4|14', '4&15', '4|15', '4&16', '4|16', '4&17', '4|17', '4&18', '4|18', '4&19', '4|19', '4&20', '4|20' }) {
    line += spec + '=' + ask(text(c, spec), gid) + ' ';
    if (Math.mod(++n, 8) == 0) {
        System.debug(line);
        line = '';
    }
}
if (line != '') System.debug(line);
// next transaction
String ask(String cond, Id gid) {
    String ns = null;
    List<String> lw = new List<String>{ 'x1', null };
    try {
        String found = '';
        for (SObject r : Database.query('SELECT FirstName FROM Contact WHERE LastName = \'Sbqc\' AND (' + cond + ') ORDER BY FirstName')) found += (String) r.get('FirstName');
        return found;
    } catch (Exception e) {
        return '!' + e.getTypeName() + ' ' + e.getMessage().replace('\n', ' ');
    }
}
String text(List<String> c, String spec) {
    Boolean whole = spec.startsWith('~');
    String s = whole ? spec.substring(1) : spec;
    String op = s.contains('&') ? '&' : s.contains('|') ? '|' : null;
    if (op == null) return c[Integer.valueOf(s)];
    List<String> ij = s.split(op == '&' ? '&' : '\\|');
    String joined = c[Integer.valueOf(ij[0])] + (op == '&' ? ' AND ' : ' OR ') + c[Integer.valueOf(ij[1])];
    return whole ? '(NOT (' + joined + '))' : joined;
}
Id gid = null;
List<String> c = new List<String>{
    '',
    '',
    '',
    '',
    'Account.Site LIKE \'x%\'',
    '(NOT Account.Site LIKE \'x%\')',
    'Account.Site LIKE :ns',
    '(NOT Account.Site LIKE :ns)',
    '',
    '',
    '',
    '',
    '',
    '',
    'ReportsTo.Title = null',
    '(NOT ReportsTo.Title = null)',
    'ReportsTo.Title != null',
    '(NOT ReportsTo.Title != null)',
    'ReportsTo.Title LIKE \'x%\'',
    '(NOT ReportsTo.Title LIKE \'x%\')',
    'ReportsTo.Title LIKE :ns',
    '(NOT ReportsTo.Title LIKE :ns)',
    'ReportsTo.Title != \'x1\'',
    '(NOT ReportsTo.Title != \'x1\')',
    'ReportsTo.Title IN :lw',
    '(NOT ReportsTo.Title IN :lw)',
    'ReportsTo.IsDeleted = false',
    '(NOT ReportsTo.IsDeleted = false)',
    'ReportsTo.IsDeleted = true',
    '(NOT ReportsTo.IsDeleted = true)',
    'ReportsTo.IsDeleted != null',
    '(NOT ReportsTo.IsDeleted != null)'
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '4&21', '4|21', '4&22', '4|22', '4&23', '4|23', '4&24', '4|24', '4&25', '4|25', '4&26', '4|26', '4&27', '4|27', '4&28', '4|28', '4&29', '4|29', '4&30', '4|30', '4&31', '4|31', '5&14', '5|14', '5&15', '5|15', '5&16', '5|16', '5&17', '5|17', '5&18', '5|18', '5&19', '5|19', '5&20', '5|20', '5&21', '5|21', '5&22', '5|22', '5&23', '5|23', '5&24', '5|24', '5&25', '5|25', '5&26', '5|26', '5&27', '5|27', '5&28', '5|28', '5&29', '5|29', '5&30', '5|30', '5&31', '5|31', '6&14', '6|14', '6&15', '6|15', '6&16', '6|16', '6&17', '6|17', '6&18', '6|18', '6&19', '6|19', '6&20', '6|20', '6&21', '6|21', '6&22', '6|22', '6&23', '6|23', '6&24', '6|24', '6&25', '6|25', '6&26', '6|26', '6&27', '6|27', '6&28', '6|28', '6&29', '6|29', '6&30', '6|30', '6&31', '6|31', '7&14' }) {
    line += spec + '=' + ask(text(c, spec), gid) + ' ';
    if (Math.mod(++n, 8) == 0) {
        System.debug(line);
        line = '';
    }
}
if (line != '') System.debug(line);
// next transaction
String ask(String cond, Id gid) {
    String ns = null;
    List<String> lw = new List<String>{ 'x1', null };
    try {
        String found = '';
        for (SObject r : Database.query('SELECT FirstName FROM Contact WHERE LastName = \'Sbqc\' AND (' + cond + ') ORDER BY FirstName')) found += (String) r.get('FirstName');
        return found;
    } catch (Exception e) {
        return '!' + e.getTypeName() + ' ' + e.getMessage().replace('\n', ' ');
    }
}
String text(List<String> c, String spec) {
    Boolean whole = spec.startsWith('~');
    String s = whole ? spec.substring(1) : spec;
    String op = s.contains('&') ? '&' : s.contains('|') ? '|' : null;
    if (op == null) return c[Integer.valueOf(s)];
    List<String> ij = s.split(op == '&' ? '&' : '\\|');
    String joined = c[Integer.valueOf(ij[0])] + (op == '&' ? ' AND ' : ' OR ') + c[Integer.valueOf(ij[1])];
    return whole ? '(NOT (' + joined + '))' : joined;
}
Id gid = null;
List<String> c = new List<String>{
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '(NOT Account.Site LIKE :ns)',
    'Account.Site != \'x1\'',
    '(NOT Account.Site != \'x1\')',
    '',
    '',
    '',
    '',
    'ReportsTo.Title = null',
    '(NOT ReportsTo.Title = null)',
    'ReportsTo.Title != null',
    '(NOT ReportsTo.Title != null)',
    'ReportsTo.Title LIKE \'x%\'',
    '(NOT ReportsTo.Title LIKE \'x%\')',
    'ReportsTo.Title LIKE :ns',
    '(NOT ReportsTo.Title LIKE :ns)',
    'ReportsTo.Title != \'x1\'',
    '(NOT ReportsTo.Title != \'x1\')',
    'ReportsTo.Title IN :lw',
    '(NOT ReportsTo.Title IN :lw)',
    'ReportsTo.IsDeleted = false',
    '(NOT ReportsTo.IsDeleted = false)',
    'ReportsTo.IsDeleted = true',
    '(NOT ReportsTo.IsDeleted = true)',
    'ReportsTo.IsDeleted != null',
    '(NOT ReportsTo.IsDeleted != null)'
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '7|14', '7&15', '7|15', '7&16', '7|16', '7&17', '7|17', '7&18', '7|18', '7&19', '7|19', '7&20', '7|20', '7&21', '7|21', '7&22', '7|22', '7&23', '7|23', '7&24', '7|24', '7&25', '7|25', '7&26', '7|26', '7&27', '7|27', '7&28', '7|28', '7&29', '7|29', '7&30', '7|30', '7&31', '7|31', '8&14', '8|14', '8&15', '8|15', '8&16', '8|16', '8&17', '8|17', '8&18', '8|18', '8&19', '8|19', '8&20', '8|20', '8&21', '8|21', '8&22', '8|22', '8&23', '8|23', '8&24', '8|24', '8&25', '8|25', '8&26', '8|26', '8&27', '8|27', '8&28', '8|28', '8&29', '8|29', '8&30', '8|30', '8&31', '8|31', '9&14', '9|14', '9&15', '9|15', '9&16', '9|16', '9&17', '9|17', '9&18', '9|18', '9&19', '9|19', '9&20', '9|20', '9&21', '9|21', '9&22', '9|22', '9&23', '9|23', '9&24', '9|24', '9&25', '9|25' }) {
    line += spec + '=' + ask(text(c, spec), gid) + ' ';
    if (Math.mod(++n, 8) == 0) {
        System.debug(line);
        line = '';
    }
}
if (line != '') System.debug(line);
// next transaction
String ask(String cond, Id gid) {
    String ns = null;
    List<String> lw = new List<String>{ 'x1', null };
    try {
        String found = '';
        for (SObject r : Database.query('SELECT FirstName FROM Contact WHERE LastName = \'Sbqc\' AND (' + cond + ') ORDER BY FirstName')) found += (String) r.get('FirstName');
        return found;
    } catch (Exception e) {
        return '!' + e.getTypeName() + ' ' + e.getMessage().replace('\n', ' ');
    }
}
String text(List<String> c, String spec) {
    Boolean whole = spec.startsWith('~');
    String s = whole ? spec.substring(1) : spec;
    String op = s.contains('&') ? '&' : s.contains('|') ? '|' : null;
    if (op == null) return c[Integer.valueOf(s)];
    List<String> ij = s.split(op == '&' ? '&' : '\\|');
    String joined = c[Integer.valueOf(ij[0])] + (op == '&' ? ' AND ' : ' OR ') + c[Integer.valueOf(ij[1])];
    return whole ? '(NOT (' + joined + '))' : joined;
}
Id gid = null;
List<String> c = new List<String>{
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '(NOT Account.Site != \'x1\')',
    'Account.Site = \'x1\'',
    '(NOT Account.Site = \'x1\')',
    'Account.Site IN :lw',
    '',
    'ReportsTo.Title = null',
    '(NOT ReportsTo.Title = null)',
    'ReportsTo.Title != null',
    '(NOT ReportsTo.Title != null)',
    'ReportsTo.Title LIKE \'x%\'',
    '(NOT ReportsTo.Title LIKE \'x%\')',
    'ReportsTo.Title LIKE :ns',
    '(NOT ReportsTo.Title LIKE :ns)',
    'ReportsTo.Title != \'x1\'',
    '(NOT ReportsTo.Title != \'x1\')',
    'ReportsTo.Title IN :lw',
    '(NOT ReportsTo.Title IN :lw)',
    'ReportsTo.IsDeleted = false',
    '(NOT ReportsTo.IsDeleted = false)',
    'ReportsTo.IsDeleted = true',
    '(NOT ReportsTo.IsDeleted = true)',
    'ReportsTo.IsDeleted != null',
    '(NOT ReportsTo.IsDeleted != null)'
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '9&26', '9|26', '9&27', '9|27', '9&28', '9|28', '9&29', '9|29', '9&30', '9|30', '9&31', '9|31', '10&14', '10|14', '10&15', '10|15', '10&16', '10|16', '10&17', '10|17', '10&18', '10|18', '10&19', '10|19', '10&20', '10|20', '10&21', '10|21', '10&22', '10|22', '10&23', '10|23', '10&24', '10|24', '10&25', '10|25', '10&26', '10|26', '10&27', '10|27', '10&28', '10|28', '10&29', '10|29', '10&30', '10|30', '10&31', '10|31', '11&14', '11|14', '11&15', '11|15', '11&16', '11|16', '11&17', '11|17', '11&18', '11|18', '11&19', '11|19', '11&20', '11|20', '11&21', '11|21', '11&22', '11|22', '11&23', '11|23', '11&24', '11|24', '11&25', '11|25', '11&26', '11|26', '11&27', '11|27', '11&28', '11|28', '11&29', '11|29', '11&30', '11|30', '11&31', '11|31', '12&14', '12|14', '12&15', '12|15', '12&16', '12|16', '12&17', '12|17', '12&18', '12|18', '12&19' }) {
    line += spec + '=' + ask(text(c, spec), gid) + ' ';
    if (Math.mod(++n, 8) == 0) {
        System.debug(line);
        line = '';
    }
}
if (line != '') System.debug(line);
// next transaction
String ask(String cond, Id gid) {
    String ns = null;
    List<String> lw = new List<String>{ 'x1', null };
    try {
        String found = '';
        for (SObject r : Database.query('SELECT FirstName FROM Contact WHERE LastName = \'Sbqc\' AND (' + cond + ') ORDER BY FirstName')) found += (String) r.get('FirstName');
        return found;
    } catch (Exception e) {
        return '!' + e.getTypeName() + ' ' + e.getMessage().replace('\n', ' ');
    }
}
String text(List<String> c, String spec) {
    Boolean whole = spec.startsWith('~');
    String s = whole ? spec.substring(1) : spec;
    String op = s.contains('&') ? '&' : s.contains('|') ? '|' : null;
    if (op == null) return c[Integer.valueOf(s)];
    List<String> ij = s.split(op == '&' ? '&' : '\\|');
    String joined = c[Integer.valueOf(ij[0])] + (op == '&' ? ' AND ' : ' OR ') + c[Integer.valueOf(ij[1])];
    return whole ? '(NOT (' + joined + '))' : joined;
}
Id gid = null;
List<String> c = new List<String>{
    'Account.Site = null',
    '',
    'Account.Site != null',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    'Account.Site IN :lw',
    '(NOT Account.Site IN :lw)',
    'ReportsTo.Title = null',
    '(NOT ReportsTo.Title = null)',
    'ReportsTo.Title != null',
    '(NOT ReportsTo.Title != null)',
    'ReportsTo.Title LIKE \'x%\'',
    '(NOT ReportsTo.Title LIKE \'x%\')',
    'ReportsTo.Title LIKE :ns',
    '(NOT ReportsTo.Title LIKE :ns)',
    'ReportsTo.Title != \'x1\'',
    '(NOT ReportsTo.Title != \'x1\')',
    'ReportsTo.Title IN :lw',
    '(NOT ReportsTo.Title IN :lw)',
    'ReportsTo.IsDeleted = false',
    '(NOT ReportsTo.IsDeleted = false)',
    'ReportsTo.IsDeleted = true',
    '(NOT ReportsTo.IsDeleted = true)',
    'ReportsTo.IsDeleted != null',
    '(NOT ReportsTo.IsDeleted != null)'
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '12|19', '12&20', '12|20', '12&21', '12|21', '12&22', '12|22', '12&23', '12|23', '12&24', '12|24', '12&25', '12|25', '12&26', '12|26', '12&27', '12|27', '12&28', '12|28', '12&29', '12|29', '12&30', '12|30', '12&31', '12|31', '13&14', '13|14', '13&15', '13|15', '13&16', '13|16', '13&17', '13|17', '13&18', '13|18', '13&19', '13|19', '13&20', '13|20', '13&21', '13|21', '13&22', '13|22', '13&23', '13|23', '13&24', '13|24', '13&25', '13|25', '13&26', '13|26', '13&27', '13|27', '13&28', '13|28', '13&29', '13|29', '13&30', '13|30', '13&31', '13|31', '~0&14', '~0|14', '~0&16', '~0|16', '~0&18', '~0|18', '~0&20', '~0|20', '~0&22', '~0|22', '~0&24', '~0|24', '~0&26', '~0|26', '~0&28', '~0|28', '~0&30', '~0|30', '~2&14', '~2|14', '~2&16', '~2|16', '~2&18', '~2|18', '~2&20', '~2|20', '~2&22', '~2|22', '~2&24', '~2|24', '~2&26', '~2|26', '~2&28', '~2|28' }) {
    line += spec + '=' + ask(text(c, spec), gid) + ' ';
    if (Math.mod(++n, 8) == 0) {
        System.debug(line);
        line = '';
    }
}
if (line != '') System.debug(line);
// next transaction
String ask(String cond, Id gid) {
    String ns = null;
    List<String> lw = new List<String>{ 'x1', null };
    try {
        String found = '';
        for (SObject r : Database.query('SELECT FirstName FROM Contact WHERE LastName = \'Sbqc\' AND (' + cond + ') ORDER BY FirstName')) found += (String) r.get('FirstName');
        return found;
    } catch (Exception e) {
        return '!' + e.getTypeName() + ' ' + e.getMessage().replace('\n', ' ');
    }
}
String text(List<String> c, String spec) {
    Boolean whole = spec.startsWith('~');
    String s = whole ? spec.substring(1) : spec;
    String op = s.contains('&') ? '&' : s.contains('|') ? '|' : null;
    if (op == null) return c[Integer.valueOf(s)];
    List<String> ij = s.split(op == '&' ? '&' : '\\|');
    String joined = c[Integer.valueOf(ij[0])] + (op == '&' ? ' AND ' : ' OR ') + c[Integer.valueOf(ij[1])];
    return whole ? '(NOT (' + joined + '))' : joined;
}
Id gid = null;
List<String> c = new List<String>{
    '',
    '',
    'Account.Site != null',
    '',
    'Account.Site LIKE \'x%\'',
    '',
    'Account.Site LIKE :ns',
    '',
    'Account.Site != \'x1\'',
    '',
    'Account.Site = \'x1\'',
    '',
    'Account.Site IN :lw',
    '',
    'ReportsTo.Title = null',
    '',
    'ReportsTo.Title != null',
    '',
    'ReportsTo.Title LIKE \'x%\'',
    '',
    'ReportsTo.Title LIKE :ns',
    '',
    'ReportsTo.Title != \'x1\'',
    '',
    'ReportsTo.Title IN :lw',
    '',
    'ReportsTo.IsDeleted = false',
    '',
    'ReportsTo.IsDeleted = true',
    '',
    'ReportsTo.IsDeleted != null',
    ''
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '~2&30', '~2|30', '~4&14', '~4|14', '~4&16', '~4|16', '~4&18', '~4|18', '~4&20', '~4|20', '~4&22', '~4|22', '~4&24', '~4|24', '~4&26', '~4|26', '~4&28', '~4|28', '~4&30', '~4|30', '~6&14', '~6|14', '~6&16', '~6|16', '~6&18', '~6|18', '~6&20', '~6|20', '~6&22', '~6|22', '~6&24', '~6|24', '~6&26', '~6|26', '~6&28', '~6|28', '~6&30', '~6|30', '~8&14', '~8|14', '~8&16', '~8|16', '~8&18', '~8|18', '~8&20', '~8|20', '~8&22', '~8|22', '~8&24', '~8|24', '~8&26', '~8|26', '~8&28', '~8|28', '~8&30', '~8|30', '~10&14', '~10|14', '~10&16', '~10|16', '~10&18', '~10|18', '~10&20', '~10|20', '~10&22', '~10|22', '~10&24', '~10|24', '~10&26', '~10|26', '~10&28', '~10|28', '~10&30', '~10|30', '~12&14', '~12|14', '~12&16', '~12|16', '~12&18', '~12|18', '~12&20', '~12|20', '~12&22', '~12|22', '~12&24', '~12|24', '~12&26', '~12|26', '~12&28', '~12|28', '~12&30', '~12|30' }) {
    line += spec + '=' + ask(text(c, spec), gid) + ' ';
    if (Math.mod(++n, 8) == 0) {
        System.debug(line);
        line = '';
    }
}
if (line != '') System.debug(line);
// next transaction
delete [SELECT Id FROM Contact WHERE LastName = 'Sbqc'];
delete [SELECT Id FROM Contact WHERE LastName IN ('Sbqm0', 'Sbqm1')];
delete [SELECT Id FROM Account WHERE Name IN ('Sbq0', 'Sbq1')];
