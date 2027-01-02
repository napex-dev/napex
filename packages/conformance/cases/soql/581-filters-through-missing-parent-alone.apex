// Each comparison through one and two lookups, alone, under NOT and beside a field of the row, in Database.query and in brackets. Rows: n without a parent, b with a blank one, g with a blank one that has a lookup, f with a filled one (spec #418).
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
    'Kin__r.Flag__c != true',
    '(NOT Kin__r.Flag__c != true)',
    'Kin__r.Flag__c = true',
    '(NOT Kin__r.Flag__c = true)',
    'Kin__r.Flag__c != false',
    '(NOT Kin__r.Flag__c != false)',
    'Kin__r.Flag__c = null',
    '(NOT Kin__r.Flag__c = null)',
    'Kin__r.Flag__c != null',
    '(NOT Kin__r.Flag__c != null)',
    'Kin__r.Flag__c = :nb',
    '(NOT Kin__r.Flag__c = :nb)',
    'Kin__r.Flag__c != :nb',
    '(NOT Kin__r.Flag__c != :nb)',
    'Kin__r.Flag__c IN (false)',
    '(NOT Kin__r.Flag__c IN (false))',
    'Kin__r.Flag__c NOT IN (true)',
    '(NOT Kin__r.Flag__c NOT IN (true))',
    'Kin__r.Flag__c IN :bl',
    '(NOT Kin__r.Flag__c IN :bl)',
    'Kin__r.Flag__c NOT IN :bl',
    '(NOT Kin__r.Flag__c NOT IN :bl)',
    'Kin__r.Text__c LIKE \'x%\'',
    '(NOT Kin__r.Text__c LIKE \'x%\')',
    'Kin__r.Text__c LIKE :ns',
    '(NOT Kin__r.Text__c LIKE :ns)',
    'Kin__r.Text__c LIKE \'%\'',
    '(NOT Kin__r.Text__c LIKE \'%\')',
    'Kin__r.Text__c = null',
    '(NOT Kin__r.Text__c = null)',
    'Kin__r.Text__c != null',
    '(NOT Kin__r.Text__c != null)',
    'Kin__r.Text__c = \'x1\'',
    '(NOT Kin__r.Text__c = \'x1\')',
    'Kin__r.Text__c != \'x1\'',
    '(NOT Kin__r.Text__c != \'x1\')',
    'Kin__r.Text__c IN :lw',
    '(NOT Kin__r.Text__c IN :lw)',
    'Kin__r.Text__c NOT IN :lw',
    '(NOT Kin__r.Text__c NOT IN :lw)',
    'Kin__r.Text__c NOT IN (\'x1\')',
    '(NOT Kin__r.Text__c NOT IN (\'x1\'))',
    'Kin__r.Text__c IN (\'x1\')',
    '(NOT Kin__r.Text__c IN (\'x1\'))',
    'Kin__r.Text__c < \'z\'',
    '(NOT Kin__r.Text__c < \'z\')',
    'Kin__r.Text__c > \'a\'',
    '(NOT Kin__r.Text__c > \'a\')',
    'Kin__r.Text__c = \'\'',
    '(NOT Kin__r.Text__c = \'\')',
    'Kin__r.Kin__c = null',
    '(NOT Kin__r.Kin__c = null)',
    'Kin__r.Kin__c != null',
    '(NOT Kin__r.Kin__c != null)',
    'Kin__r.Kin__c = :gid',
    '(NOT Kin__r.Kin__c = :gid)',
    'Kin__r.Kin__c != :gid',
    '(NOT Kin__r.Kin__c != :gid)',
    'Kin__r.Kin__c IN :idl',
    '(NOT Kin__r.Kin__c IN :idl)',
    'Kin__r.Kin__c NOT IN :idl',
    '(NOT Kin__r.Kin__c NOT IN :idl)',
    'Kin__r.Kin__c NOT IN (:gid)',
    '(NOT Kin__r.Kin__c NOT IN (:gid))',
    'Kin__r.Amount__c > 0',
    '(NOT Kin__r.Amount__c > 0)',
    'Kin__r.Amount__c < 10',
    '(NOT Kin__r.Amount__c < 10)',
    'Kin__r.Amount__c = null',
    '(NOT Kin__r.Amount__c = null)',
    'Kin__r.Amount__c != null',
    '(NOT Kin__r.Amount__c != null)',
    'Kin__r.Amount__c != 4',
    '(NOT Kin__r.Amount__c != 4)',
    'Kin__r.Multi__c INCLUDES (\'Red\')',
    '(NOT Kin__r.Multi__c INCLUDES (\'Red\'))',
    'Kin__r.Multi__c EXCLUDES (\'Red\')',
    '(NOT Kin__r.Multi__c EXCLUDES (\'Red\'))',
    'Kin__r.Multi__c INCLUDES (\'\')',
    '(NOT Kin__r.Multi__c INCLUDES (\'\'))',
    'Kin__r.Multi__c EXCLUDES (\'\')',
    '(NOT Kin__r.Multi__c EXCLUDES (\'\'))',
    'Kin__r.Id = null',
    '(NOT Kin__r.Id = null)',
    'Kin__r.Id != null',
    '(NOT Kin__r.Id != null)',
    'Kin__r.Name != \'zz\'',
    '(NOT Kin__r.Name != \'zz\')',
    'Kin__r.Kin__r.Flag__c = false',
    '(NOT Kin__r.Kin__r.Flag__c = false)',
    'Kin__r.Kin__r.Flag__c != true',
    '(NOT Kin__r.Kin__r.Flag__c != true)',
    'Kin__r.Kin__r.Flag__c = true',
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
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    ''
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46', '47', '48', '49', '50', '51', '52', '53', '54', '55', '56', '57', '58', '59', '60', '61', '62', '63', '64', '65', '66', '67', '68', '69', '70', '71', '72', '73', '74', '75', '76', '77', '78', '79', '80', '81', '82', '83', '84', '85', '86', '87', '88', '89', '90', '91', '92', '93', '94' }) {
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
    '(NOT Kin__r.Kin__r.Flag__c = true)',
    'Kin__r.Kin__r.Flag__c != false',
    '(NOT Kin__r.Kin__r.Flag__c != false)',
    'Kin__r.Kin__r.Flag__c = null',
    '(NOT Kin__r.Kin__r.Flag__c = null)',
    'Kin__r.Kin__r.Flag__c != null',
    '(NOT Kin__r.Kin__r.Flag__c != null)',
    'Kin__r.Kin__r.Flag__c = :nb',
    '(NOT Kin__r.Kin__r.Flag__c = :nb)',
    'Kin__r.Kin__r.Flag__c != :nb',
    '(NOT Kin__r.Kin__r.Flag__c != :nb)',
    'Kin__r.Kin__r.Flag__c IN (false)',
    '(NOT Kin__r.Kin__r.Flag__c IN (false))',
    'Kin__r.Kin__r.Flag__c NOT IN (true)',
    '(NOT Kin__r.Kin__r.Flag__c NOT IN (true))',
    'Kin__r.Kin__r.Flag__c IN :bl',
    '(NOT Kin__r.Kin__r.Flag__c IN :bl)',
    'Kin__r.Kin__r.Flag__c NOT IN :bl',
    '(NOT Kin__r.Kin__r.Flag__c NOT IN :bl)',
    'Kin__r.Kin__r.Text__c LIKE \'x%\'',
    '(NOT Kin__r.Kin__r.Text__c LIKE \'x%\')',
    'Kin__r.Kin__r.Text__c LIKE :ns',
    '(NOT Kin__r.Kin__r.Text__c LIKE :ns)',
    'Kin__r.Kin__r.Text__c LIKE \'%\'',
    '(NOT Kin__r.Kin__r.Text__c LIKE \'%\')',
    'Kin__r.Kin__r.Text__c = null',
    '(NOT Kin__r.Kin__r.Text__c = null)',
    'Kin__r.Kin__r.Text__c != null',
    '(NOT Kin__r.Kin__r.Text__c != null)',
    'Kin__r.Kin__r.Text__c = \'x1\'',
    '(NOT Kin__r.Kin__r.Text__c = \'x1\')',
    'Kin__r.Kin__r.Text__c != \'x1\'',
    '(NOT Kin__r.Kin__r.Text__c != \'x1\')',
    'Kin__r.Kin__r.Text__c IN :lw',
    '(NOT Kin__r.Kin__r.Text__c IN :lw)',
    'Kin__r.Kin__r.Text__c NOT IN :lw',
    '(NOT Kin__r.Kin__r.Text__c NOT IN :lw)',
    'Kin__r.Kin__r.Text__c NOT IN (\'x1\')',
    '(NOT Kin__r.Kin__r.Text__c NOT IN (\'x1\'))',
    'Kin__r.Kin__r.Text__c IN (\'x1\')',
    '(NOT Kin__r.Kin__r.Text__c IN (\'x1\'))',
    'Kin__r.Kin__r.Text__c < \'z\'',
    '(NOT Kin__r.Kin__r.Text__c < \'z\')',
    'Kin__r.Kin__r.Text__c > \'a\'',
    '(NOT Kin__r.Kin__r.Text__c > \'a\')',
    'Kin__r.Kin__r.Text__c = \'\'',
    '(NOT Kin__r.Kin__r.Text__c = \'\')',
    'Kin__r.Kin__r.Kin__c = null',
    '(NOT Kin__r.Kin__r.Kin__c = null)',
    'Kin__r.Kin__r.Kin__c != null',
    '(NOT Kin__r.Kin__r.Kin__c != null)',
    'Kin__r.Kin__r.Kin__c = :gid',
    '(NOT Kin__r.Kin__r.Kin__c = :gid)',
    'Kin__r.Kin__r.Kin__c != :gid',
    '(NOT Kin__r.Kin__r.Kin__c != :gid)',
    'Kin__r.Kin__r.Kin__c IN :idl',
    '(NOT Kin__r.Kin__r.Kin__c IN :idl)',
    'Kin__r.Kin__r.Kin__c NOT IN :idl',
    '(NOT Kin__r.Kin__r.Kin__c NOT IN :idl)',
    'Kin__r.Kin__r.Kin__c NOT IN (:gid)',
    '(NOT Kin__r.Kin__r.Kin__c NOT IN (:gid))',
    'Kin__r.Kin__r.Amount__c > 0',
    '(NOT Kin__r.Kin__r.Amount__c > 0)',
    'Kin__r.Kin__r.Amount__c < 10',
    '(NOT Kin__r.Kin__r.Amount__c < 10)',
    'Kin__r.Kin__r.Amount__c = null',
    '(NOT Kin__r.Kin__r.Amount__c = null)',
    'Kin__r.Kin__r.Amount__c != null',
    '(NOT Kin__r.Kin__r.Amount__c != null)',
    'Kin__r.Kin__r.Amount__c != 4',
    '(NOT Kin__r.Kin__r.Amount__c != 4)',
    'Kin__r.Kin__r.Multi__c INCLUDES (\'Red\')',
    '(NOT Kin__r.Kin__r.Multi__c INCLUDES (\'Red\'))',
    'Kin__r.Kin__r.Multi__c EXCLUDES (\'Red\')',
    '(NOT Kin__r.Kin__r.Multi__c EXCLUDES (\'Red\'))',
    'Kin__r.Kin__r.Multi__c INCLUDES (\'\')',
    '(NOT Kin__r.Kin__r.Multi__c INCLUDES (\'\'))',
    'Kin__r.Kin__r.Multi__c EXCLUDES (\'\')',
    '(NOT Kin__r.Kin__r.Multi__c EXCLUDES (\'\'))',
    'Kin__r.Kin__r.Id = null',
    '(NOT Kin__r.Kin__r.Id = null)',
    'Kin__r.Kin__r.Id != null',
    '(NOT Kin__r.Kin__r.Id != null)',
    'Kin__r.Kin__r.Name != \'zz\'',
    '(NOT Kin__r.Kin__r.Name != \'zz\')'
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '95', '96', '97', '98', '99', '100', '101', '102', '103', '104', '105', '106', '107', '108', '109', '110', '111', '112', '113', '114', '115', '116', '117', '118', '119', '120', '121', '122', '123', '124', '125', '126', '127', '128', '129', '130', '131', '132', '133', '134', '135', '136', '137', '138', '139', '140', '141', '142', '143', '144', '145', '146', '147', '148', '149', '150', '151', '152', '153', '154', '155', '156', '157', '158', '159', '160', '161', '162', '163', '164', '165', '166', '167', '168', '169', '170', '171', '172', '173', '174', '175', '176', '177', '178', '179' }) {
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
    'Kin__r.Flag__c = false',
    '(NOT Kin__r.Flag__c = false)',
    'Kin__r.Flag__c != true',
    '(NOT Kin__r.Flag__c != true)',
    'Kin__r.Flag__c = true',
    '(NOT Kin__r.Flag__c = true)',
    'Kin__r.Flag__c != false',
    '(NOT Kin__r.Flag__c != false)',
    'Kin__r.Flag__c = null',
    '(NOT Kin__r.Flag__c = null)',
    'Kin__r.Flag__c != null',
    '(NOT Kin__r.Flag__c != null)',
    'Kin__r.Flag__c = :nb',
    '(NOT Kin__r.Flag__c = :nb)',
    'Kin__r.Flag__c != :nb',
    '(NOT Kin__r.Flag__c != :nb)',
    'Kin__r.Flag__c IN (false)',
    '(NOT Kin__r.Flag__c IN (false))',
    'Kin__r.Flag__c NOT IN (true)',
    '(NOT Kin__r.Flag__c NOT IN (true))',
    'Kin__r.Flag__c IN :bl',
    '(NOT Kin__r.Flag__c IN :bl)',
    'Kin__r.Flag__c NOT IN :bl',
    '(NOT Kin__r.Flag__c NOT IN :bl)',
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
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    'Name != \'zz\'',
    'Name = \'zz\'',
    'Name = \'n\''
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '0|90', '0|91', '0|92', '0&92', '1|90', '1|91', '1|92', '1&92', '2|90', '2|91', '2|92', '2&92', '3|90', '3|91', '3|92', '3&92', '4|90', '4|91', '4|92', '4&92', '5|90', '5|91', '5|92', '5&92', '6|90', '6|91', '6|92', '6&92', '7|90', '7|91', '7|92', '7&92', '8|90', '8|91', '8|92', '8&92', '9|90', '9|91', '9|92', '9&92', '10|90', '10|91', '10|92', '10&92', '11|90', '11|91', '11|92', '11&92', '12|90', '12|91', '12|92', '12&92', '13|90', '13|91', '13|92', '13&92', '14|90', '14|91', '14|92', '14&92', '15|90', '15|91', '15|92', '15&92', '16|90', '16|91', '16|92', '16&92', '17|90', '17|91', '17|92', '17&92', '18|90', '18|91', '18|92', '18&92', '19|90', '19|91', '19|92', '19&92', '20|90', '20|91', '20|92', '20&92', '21|90', '21|91', '21|92', '21&92', '22|90', '22|91', '22|92', '22&92', '23|90', '23|91', '23|92' }) {
    line += spec + '=' + ask(text(c, spec), gid) + ' ';
    if (Math.mod(++n, 8) == 0) {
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
    '',
    '',
    '',
    '',
    '(NOT Kin__r.Flag__c NOT IN :bl)',
    'Kin__r.Text__c LIKE \'x%\'',
    '(NOT Kin__r.Text__c LIKE \'x%\')',
    'Kin__r.Text__c LIKE :ns',
    '(NOT Kin__r.Text__c LIKE :ns)',
    'Kin__r.Text__c LIKE \'%\'',
    '(NOT Kin__r.Text__c LIKE \'%\')',
    'Kin__r.Text__c = null',
    '(NOT Kin__r.Text__c = null)',
    'Kin__r.Text__c != null',
    '(NOT Kin__r.Text__c != null)',
    'Kin__r.Text__c = \'x1\'',
    '(NOT Kin__r.Text__c = \'x1\')',
    'Kin__r.Text__c != \'x1\'',
    '(NOT Kin__r.Text__c != \'x1\')',
    'Kin__r.Text__c IN :lw',
    '(NOT Kin__r.Text__c IN :lw)',
    'Kin__r.Text__c NOT IN :lw',
    '(NOT Kin__r.Text__c NOT IN :lw)',
    'Kin__r.Text__c NOT IN (\'x1\')',
    '(NOT Kin__r.Text__c NOT IN (\'x1\'))',
    'Kin__r.Text__c IN (\'x1\')',
    '(NOT Kin__r.Text__c IN (\'x1\'))',
    'Kin__r.Text__c < \'z\'',
    '(NOT Kin__r.Text__c < \'z\')',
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
    '',
    '',
    '',
    '',
    'Name != \'zz\'',
    'Name = \'zz\'',
    'Name = \'n\''
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '23&92', '24|90', '24|91', '24|92', '24&92', '25|90', '25|91', '25|92', '25&92', '26|90', '26|91', '26|92', '26&92', '27|90', '27|91', '27|92', '27&92', '28|90', '28|91', '28|92', '28&92', '29|90', '29|91', '29|92', '29&92', '30|90', '30|91', '30|92', '30&92', '31|90', '31|91', '31|92', '31&92', '32|90', '32|91', '32|92', '32&92', '33|90', '33|91', '33|92', '33&92', '34|90', '34|91', '34|92', '34&92', '35|90', '35|91', '35|92', '35&92', '36|90', '36|91', '36|92', '36&92', '37|90', '37|91', '37|92', '37&92', '38|90', '38|91', '38|92', '38&92', '39|90', '39|91', '39|92', '39&92', '40|90', '40|91', '40|92', '40&92', '41|90', '41|91', '41|92', '41&92', '42|90', '42|91', '42|92', '42&92', '43|90', '43|91', '43|92', '43&92', '44|90', '44|91', '44|92', '44&92', '45|90', '45|91', '45|92', '45&92', '46|90', '46|91', '46|92', '46&92', '47|90', '47|91' }) {
    line += spec + '=' + ask(text(c, spec), gid) + ' ';
    if (Math.mod(++n, 8) == 0) {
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
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '(NOT Kin__r.Text__c < \'z\')',
    'Kin__r.Text__c > \'a\'',
    '(NOT Kin__r.Text__c > \'a\')',
    'Kin__r.Text__c = \'\'',
    '(NOT Kin__r.Text__c = \'\')',
    'Kin__r.Kin__c = null',
    '(NOT Kin__r.Kin__c = null)',
    'Kin__r.Kin__c != null',
    '(NOT Kin__r.Kin__c != null)',
    'Kin__r.Kin__c = :gid',
    '(NOT Kin__r.Kin__c = :gid)',
    'Kin__r.Kin__c != :gid',
    '(NOT Kin__r.Kin__c != :gid)',
    'Kin__r.Kin__c IN :idl',
    '(NOT Kin__r.Kin__c IN :idl)',
    'Kin__r.Kin__c NOT IN :idl',
    '(NOT Kin__r.Kin__c NOT IN :idl)',
    'Kin__r.Kin__c NOT IN (:gid)',
    '(NOT Kin__r.Kin__c NOT IN (:gid))',
    'Kin__r.Amount__c > 0',
    '(NOT Kin__r.Amount__c > 0)',
    'Kin__r.Amount__c < 10',
    '(NOT Kin__r.Amount__c < 10)',
    'Kin__r.Amount__c = null',
    '(NOT Kin__r.Amount__c = null)',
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
    'Name != \'zz\'',
    'Name = \'zz\'',
    'Name = \'n\''
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '47|92', '47&92', '48|90', '48|91', '48|92', '48&92', '49|90', '49|91', '49|92', '49&92', '50|90', '50|91', '50|92', '50&92', '51|90', '51|91', '51|92', '51&92', '52|90', '52|91', '52|92', '52&92', '53|90', '53|91', '53|92', '53&92', '54|90', '54|91', '54|92', '54&92', '55|90', '55|91', '55|92', '55&92', '56|90', '56|91', '56|92', '56&92', '57|90', '57|91', '57|92', '57&92', '58|90', '58|91', '58|92', '58&92', '59|90', '59|91', '59|92', '59&92', '60|90', '60|91', '60|92', '60&92', '61|90', '61|91', '61|92', '61&92', '62|90', '62|91', '62|92', '62&92', '63|90', '63|91', '63|92', '63&92', '64|90', '64|91', '64|92', '64&92', '65|90', '65|91', '65|92', '65&92', '66|90', '66|91', '66|92', '66&92', '67|90', '67|91', '67|92', '67&92', '68|90', '68|91', '68|92', '68&92', '69|90', '69|91', '69|92', '69&92', '70|90', '70|91', '70|92', '70&92', '71|90' }) {
    line += spec + '=' + ask(text(c, spec), gid) + ' ';
    if (Math.mod(++n, 8) == 0) {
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
    '(NOT Kin__r.Amount__c = null)',
    'Kin__r.Amount__c != null',
    '(NOT Kin__r.Amount__c != null)',
    'Kin__r.Amount__c != 4',
    '(NOT Kin__r.Amount__c != 4)',
    'Kin__r.Multi__c INCLUDES (\'Red\')',
    '(NOT Kin__r.Multi__c INCLUDES (\'Red\'))',
    'Kin__r.Multi__c EXCLUDES (\'Red\')',
    '(NOT Kin__r.Multi__c EXCLUDES (\'Red\'))',
    'Kin__r.Multi__c INCLUDES (\'\')',
    '(NOT Kin__r.Multi__c INCLUDES (\'\'))',
    'Kin__r.Multi__c EXCLUDES (\'\')',
    '(NOT Kin__r.Multi__c EXCLUDES (\'\'))',
    'Kin__r.Id = null',
    '(NOT Kin__r.Id = null)',
    'Kin__r.Id != null',
    '(NOT Kin__r.Id != null)',
    'Kin__r.Name != \'zz\'',
    '(NOT Kin__r.Name != \'zz\')',
    'Name != \'zz\'',
    'Name = \'zz\'',
    'Name = \'n\''
};
String line = '';
Integer n = 0;
for (String spec : new List<String>{ '71|91', '71|92', '71&92', '72|90', '72|91', '72|92', '72&92', '73|90', '73|91', '73|92', '73&92', '74|90', '74|91', '74|92', '74&92', '75|90', '75|91', '75|92', '75&92', '76|90', '76|91', '76|92', '76&92', '77|90', '77|91', '77|92', '77&92', '78|90', '78|91', '78|92', '78&92', '79|90', '79|91', '79|92', '79&92', '80|90', '80|91', '80|92', '80&92', '81|90', '81|91', '81|92', '81&92', '82|90', '82|91', '82|92', '82&92', '83|90', '83|91', '83|92', '83&92', '84|90', '84|91', '84|92', '84&92', '85|90', '85|91', '85|92', '85&92', '86|90', '86|91', '86|92', '86&92', '87|90', '87|91', '87|92', '87&92', '88|90', '88|91', '88|92', '88&92', '89|90', '89|91', '89|92', '89&92' }) {
    line += spec + '=' + ask(text(c, spec), gid) + ' ';
    if (Math.mod(++n, 8) == 0) {
        System.debug(line);
        line = '';
    }
}
if (line != '') System.debug(line);
// next transaction
Id gid = [SELECT Id FROM Sb_Prior__c WHERE Name = 'g1' LIMIT 1].Id;
Boolean nb = null;
String ns = null;
List<String> lw = new List<String>{ 'x1', null };
String found(List<Sb_Prior__c> rows) {
    String out = '';
    for (Sb_Prior__c r : rows) out += r.Name;
    return out;
}
try { System.debug('0 ' + found([SELECT Name FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g') AND (Kin__r.Flag__c = false) ORDER BY Name])); } catch (Exception e) { System.debug('0 ! ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('1 ' + found([SELECT Name FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g') AND ((NOT Kin__r.Flag__c = true)) ORDER BY Name])); } catch (Exception e) { System.debug('1 ! ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('2 ' + found([SELECT Name FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g') AND (Kin__r.Flag__c = false OR Name = 'n') ORDER BY Name])); } catch (Exception e) { System.debug('2 ! ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('3 ' + found([SELECT Name FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g') AND (Kin__r.Flag__c = null) ORDER BY Name])); } catch (Exception e) { System.debug('3 ! ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('4 ' + found([SELECT Name FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g') AND (Kin__r.Flag__c != :nb) ORDER BY Name])); } catch (Exception e) { System.debug('4 ! ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('5 ' + found([SELECT Name FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g') AND ((NOT Kin__r.Text__c LIKE 'x%')) ORDER BY Name])); } catch (Exception e) { System.debug('5 ! ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('6 ' + found([SELECT Name FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g') AND ((NOT Kin__r.Text__c LIKE :ns)) ORDER BY Name])); } catch (Exception e) { System.debug('6 ! ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('7 ' + found([SELECT Name FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g') AND (Kin__r.Text__c LIKE :ns OR Name = 'n') ORDER BY Name])); } catch (Exception e) { System.debug('7 ! ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('8 ' + found([SELECT Name FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g') AND (Kin__r.Text__c != 'x1' OR Name = 'n') ORDER BY Name])); } catch (Exception e) { System.debug('8 ! ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('9 ' + found([SELECT Name FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g') AND (Kin__r.Text__c = null OR Name = 'n') ORDER BY Name])); } catch (Exception e) { System.debug('9 ! ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('10 ' + found([SELECT Name FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g') AND (Kin__r.Text__c IN :lw OR Name = 'n') ORDER BY Name])); } catch (Exception e) { System.debug('10 ! ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('11 ' + found([SELECT Name FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g') AND (Kin__r.Text__c NOT IN :lw OR Name = 'n') ORDER BY Name])); } catch (Exception e) { System.debug('11 ! ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('12 ' + found([SELECT Name FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g') AND (Kin__r.Kin__c != :gid OR Name = 'n') ORDER BY Name])); } catch (Exception e) { System.debug('12 ! ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('13 ' + found([SELECT Name FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g') AND (Kin__r.Multi__c EXCLUDES ('Red') OR Name = 'n') ORDER BY Name])); } catch (Exception e) { System.debug('13 ! ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('14 ' + found([SELECT Name FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g') AND ((NOT (Kin__r.Flag__c = true AND Name = 'n'))) ORDER BY Name])); } catch (Exception e) { System.debug('14 ! ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('15 ' + found([SELECT Name FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g') AND (Kin__r.Kin__r.Flag__c = false OR Name = 'n') ORDER BY Name])); } catch (Exception e) { System.debug('15 ! ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('16 ' + found([SELECT Name FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g') AND (Kin__r.Kin__r.Text__c = null OR Name = 'n') ORDER BY Name])); } catch (Exception e) { System.debug('16 ! ' + e.getTypeName() + ': ' + e.getMessage()); }
// next transaction
delete [SELECT Id FROM Sb_Prior__c WHERE Name IN ('n', 'b', 'f', 'g')];
delete [SELECT Id FROM Sb_Prior__c WHERE Name IN ('p0', 'p1', 'p2')];
delete [SELECT Id FROM Sb_Prior__c WHERE Name IN ('g0', 'g1')];
