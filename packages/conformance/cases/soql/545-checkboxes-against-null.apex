// A custom and a standard checkbox, on the record and on a parent that is or is not there, against null, a null Set and collections holding null (#352).
Savepoint sp = Database.setSavepoint();
Boolean nb = null;
Set<Boolean> nullSet = null;
List<Boolean> nl = new List<Boolean>{ null };
Set<Boolean> ns = new Set<Boolean>{ null };
List<Boolean> tl = new List<Boolean>{ null, true };
Set<Boolean> ts = new Set<Boolean>{ null, true };
Sb_Parent__c yes = new Sb_Parent__c(Name = '1', Active__c = true);
Sb_Parent__c no = new Sb_Parent__c(Name = '2', Active__c = false);
insert new List<Sb_Parent__c>{ yes, no };
String keys(List<SObject> rows) {
    String found = '';
    for (SObject row : rows) found += (String) row.get('Name');
    return '{' + found + '}';
}
String x0 = 'custom own = null';
try { x0 += ' brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND Active__c = null ORDER BY Name]); } catch (Exception e) { x0 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x0 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND Active__c = null ORDER BY Name')); } catch (Exception e) { x0 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x0 += ' not brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND (NOT Active__c = null) ORDER BY Name]); } catch (Exception e) { x0 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x0 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND (NOT Active__c = null) ORDER BY Name')); } catch (Exception e) { x0 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x0);
String x1 = 'custom own != null';
try { x1 += ' brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND Active__c != null ORDER BY Name]); } catch (Exception e) { x1 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x1 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND Active__c != null ORDER BY Name')); } catch (Exception e) { x1 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x1 += ' not brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND (NOT Active__c != null) ORDER BY Name]); } catch (Exception e) { x1 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x1 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND (NOT Active__c != null) ORDER BY Name')); } catch (Exception e) { x1 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x1);
String x2 = 'custom own = nullBoolean';
try { x2 += ' brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND Active__c = :nb ORDER BY Name]); } catch (Exception e) { x2 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x2 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND Active__c = :nb ORDER BY Name')); } catch (Exception e) { x2 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x2 += ' not brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND (NOT Active__c = :nb) ORDER BY Name]); } catch (Exception e) { x2 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x2 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND (NOT Active__c = :nb) ORDER BY Name')); } catch (Exception e) { x2 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x2);
String x3 = 'custom own != nullBoolean';
try { x3 += ' brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND Active__c != :nb ORDER BY Name]); } catch (Exception e) { x3 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x3 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND Active__c != :nb ORDER BY Name')); } catch (Exception e) { x3 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x3 += ' not brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND (NOT Active__c != :nb) ORDER BY Name]); } catch (Exception e) { x3 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x3 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND (NOT Active__c != :nb) ORDER BY Name')); } catch (Exception e) { x3 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x3);
String x4 = 'custom own IN null Set';
try { x4 += ' brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND Active__c IN :nullSet ORDER BY Name]); } catch (Exception e) { x4 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x4 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND Active__c IN :nullSet ORDER BY Name')); } catch (Exception e) { x4 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x4 += ' not brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND (NOT Active__c IN :nullSet) ORDER BY Name]); } catch (Exception e) { x4 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x4 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND (NOT Active__c IN :nullSet) ORDER BY Name')); } catch (Exception e) { x4 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x4);
String x5 = 'custom own NOT IN null Set';
try { x5 += ' brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND Active__c NOT IN :nullSet ORDER BY Name]); } catch (Exception e) { x5 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x5 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND Active__c NOT IN :nullSet ORDER BY Name')); } catch (Exception e) { x5 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x5 += ' not brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND (NOT Active__c NOT IN :nullSet) ORDER BY Name]); } catch (Exception e) { x5 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x5 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND (NOT Active__c NOT IN :nullSet) ORDER BY Name')); } catch (Exception e) { x5 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x5);
String x6 = 'custom own IN {null} List';
try { x6 += ' brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND Active__c IN :nl ORDER BY Name]); } catch (Exception e) { x6 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x6 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND Active__c IN :nl ORDER BY Name')); } catch (Exception e) { x6 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x6 += ' not brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND (NOT Active__c IN :nl) ORDER BY Name]); } catch (Exception e) { x6 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x6 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND (NOT Active__c IN :nl) ORDER BY Name')); } catch (Exception e) { x6 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x6);
String x7 = 'custom own NOT IN {null} List';
try { x7 += ' brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND Active__c NOT IN :nl ORDER BY Name]); } catch (Exception e) { x7 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x7 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND Active__c NOT IN :nl ORDER BY Name')); } catch (Exception e) { x7 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x7 += ' not brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND (NOT Active__c NOT IN :nl) ORDER BY Name]); } catch (Exception e) { x7 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x7 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND (NOT Active__c NOT IN :nl) ORDER BY Name')); } catch (Exception e) { x7 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x7);
String x8 = 'custom own IN {null} Set';
try { x8 += ' brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND Active__c IN :ns ORDER BY Name]); } catch (Exception e) { x8 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x8 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND Active__c IN :ns ORDER BY Name')); } catch (Exception e) { x8 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x8 += ' not brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND (NOT Active__c IN :ns) ORDER BY Name]); } catch (Exception e) { x8 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x8 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND (NOT Active__c IN :ns) ORDER BY Name')); } catch (Exception e) { x8 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x8);
String x9 = 'custom own NOT IN {null} Set';
try { x9 += ' brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND Active__c NOT IN :ns ORDER BY Name]); } catch (Exception e) { x9 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x9 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND Active__c NOT IN :ns ORDER BY Name')); } catch (Exception e) { x9 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x9 += ' not brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND (NOT Active__c NOT IN :ns) ORDER BY Name]); } catch (Exception e) { x9 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x9 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND (NOT Active__c NOT IN :ns) ORDER BY Name')); } catch (Exception e) { x9 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x9);
String x10 = 'custom own IN {null,true} List';
try { x10 += ' brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND Active__c IN :tl ORDER BY Name]); } catch (Exception e) { x10 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x10 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND Active__c IN :tl ORDER BY Name')); } catch (Exception e) { x10 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x10 += ' not brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND (NOT Active__c IN :tl) ORDER BY Name]); } catch (Exception e) { x10 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x10 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND (NOT Active__c IN :tl) ORDER BY Name')); } catch (Exception e) { x10 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x10);
String x11 = 'custom own NOT IN {null,true} List';
try { x11 += ' brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND Active__c NOT IN :tl ORDER BY Name]); } catch (Exception e) { x11 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x11 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND Active__c NOT IN :tl ORDER BY Name')); } catch (Exception e) { x11 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x11 += ' not brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND (NOT Active__c NOT IN :tl) ORDER BY Name]); } catch (Exception e) { x11 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x11 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND (NOT Active__c NOT IN :tl) ORDER BY Name')); } catch (Exception e) { x11 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x11);
String x12 = 'custom own IN {null,true} Set';
try { x12 += ' brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND Active__c IN :ts ORDER BY Name]); } catch (Exception e) { x12 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x12 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND Active__c IN :ts ORDER BY Name')); } catch (Exception e) { x12 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x12 += ' not brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND (NOT Active__c IN :ts) ORDER BY Name]); } catch (Exception e) { x12 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x12 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND (NOT Active__c IN :ts) ORDER BY Name')); } catch (Exception e) { x12 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x12);
String x13 = 'custom own NOT IN {null,true} Set';
try { x13 += ' brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND Active__c NOT IN :ts ORDER BY Name]); } catch (Exception e) { x13 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x13 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND Active__c NOT IN :ts ORDER BY Name')); } catch (Exception e) { x13 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x13 += ' not brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND (NOT Active__c NOT IN :ts) ORDER BY Name]); } catch (Exception e) { x13 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x13 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND (NOT Active__c NOT IN :ts) ORDER BY Name')); } catch (Exception e) { x13 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x13);
String x14 = 'custom own = true';
try { x14 += ' brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND Active__c = true ORDER BY Name]); } catch (Exception e) { x14 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x14 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND Active__c = true ORDER BY Name')); } catch (Exception e) { x14 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x14 += ' not brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND (NOT Active__c = true) ORDER BY Name]); } catch (Exception e) { x14 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x14 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND (NOT Active__c = true) ORDER BY Name')); } catch (Exception e) { x14 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x14);
String x15 = 'custom own = false';
try { x15 += ' brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND Active__c = false ORDER BY Name]); } catch (Exception e) { x15 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x15 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND Active__c = false ORDER BY Name')); } catch (Exception e) { x15 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x15 += ' not brackets ' + keys([SELECT Name FROM Sb_Parent__c WHERE Name IN ('1','2') AND (NOT Active__c = false) ORDER BY Name]); } catch (Exception e) { x15 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x15 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Parent__c WHERE Name IN (\'1\',\'2\') AND (NOT Active__c = false) ORDER BY Name')); } catch (Exception e) { x15 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x15);
Database.rollback(sp);
// next transaction
Savepoint sp = Database.setSavepoint();
Boolean nb = null;
Set<Boolean> nullSet = null;
List<Boolean> nl = new List<Boolean>{ null };
Set<Boolean> ns = new Set<Boolean>{ null };
List<Boolean> tl = new List<Boolean>{ null, true };
Set<Boolean> ts = new Set<Boolean>{ null, true };
Sb_Parent__c yes = new Sb_Parent__c(Name = '1', Active__c = true);
Sb_Parent__c no = new Sb_Parent__c(Name = '2', Active__c = false);
insert new List<Sb_Parent__c>{ yes, no };
insert new List<Sb_Formula__c>{ new Sb_Formula__c(Name = '1', Parent__c = yes.Id), new Sb_Formula__c(Name = '2', Parent__c = no.Id), new Sb_Formula__c(Name = '3') };
String keys(List<SObject> rows) {
    String found = '';
    for (SObject row : rows) found += (String) row.get('Name');
    return '{' + found + '}';
}
String x0 = 'custom parent = null';
try { x0 += ' brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND Parent__r.Active__c = null ORDER BY Name]); } catch (Exception e) { x0 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x0 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND Parent__r.Active__c = null ORDER BY Name')); } catch (Exception e) { x0 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x0 += ' not brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND (NOT Parent__r.Active__c = null) ORDER BY Name]); } catch (Exception e) { x0 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x0 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND (NOT Parent__r.Active__c = null) ORDER BY Name')); } catch (Exception e) { x0 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x0);
String x1 = 'custom parent != null';
try { x1 += ' brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND Parent__r.Active__c != null ORDER BY Name]); } catch (Exception e) { x1 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x1 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND Parent__r.Active__c != null ORDER BY Name')); } catch (Exception e) { x1 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x1 += ' not brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND (NOT Parent__r.Active__c != null) ORDER BY Name]); } catch (Exception e) { x1 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x1 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND (NOT Parent__r.Active__c != null) ORDER BY Name')); } catch (Exception e) { x1 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x1);
String x2 = 'custom parent = nullBoolean';
try { x2 += ' brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND Parent__r.Active__c = :nb ORDER BY Name]); } catch (Exception e) { x2 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x2 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND Parent__r.Active__c = :nb ORDER BY Name')); } catch (Exception e) { x2 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x2 += ' not brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND (NOT Parent__r.Active__c = :nb) ORDER BY Name]); } catch (Exception e) { x2 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x2 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND (NOT Parent__r.Active__c = :nb) ORDER BY Name')); } catch (Exception e) { x2 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x2);
String x3 = 'custom parent != nullBoolean';
try { x3 += ' brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND Parent__r.Active__c != :nb ORDER BY Name]); } catch (Exception e) { x3 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x3 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND Parent__r.Active__c != :nb ORDER BY Name')); } catch (Exception e) { x3 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x3 += ' not brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND (NOT Parent__r.Active__c != :nb) ORDER BY Name]); } catch (Exception e) { x3 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x3 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND (NOT Parent__r.Active__c != :nb) ORDER BY Name')); } catch (Exception e) { x3 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x3);
String x4 = 'custom parent IN null Set';
try { x4 += ' brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND Parent__r.Active__c IN :nullSet ORDER BY Name]); } catch (Exception e) { x4 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x4 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND Parent__r.Active__c IN :nullSet ORDER BY Name')); } catch (Exception e) { x4 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x4 += ' not brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND (NOT Parent__r.Active__c IN :nullSet) ORDER BY Name]); } catch (Exception e) { x4 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x4 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND (NOT Parent__r.Active__c IN :nullSet) ORDER BY Name')); } catch (Exception e) { x4 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x4);
String x5 = 'custom parent NOT IN null Set';
try { x5 += ' brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND Parent__r.Active__c NOT IN :nullSet ORDER BY Name]); } catch (Exception e) { x5 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x5 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND Parent__r.Active__c NOT IN :nullSet ORDER BY Name')); } catch (Exception e) { x5 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x5 += ' not brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND (NOT Parent__r.Active__c NOT IN :nullSet) ORDER BY Name]); } catch (Exception e) { x5 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x5 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND (NOT Parent__r.Active__c NOT IN :nullSet) ORDER BY Name')); } catch (Exception e) { x5 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x5);
String x6 = 'custom parent IN {null} List';
try { x6 += ' brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND Parent__r.Active__c IN :nl ORDER BY Name]); } catch (Exception e) { x6 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x6 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND Parent__r.Active__c IN :nl ORDER BY Name')); } catch (Exception e) { x6 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x6 += ' not brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND (NOT Parent__r.Active__c IN :nl) ORDER BY Name]); } catch (Exception e) { x6 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x6 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND (NOT Parent__r.Active__c IN :nl) ORDER BY Name')); } catch (Exception e) { x6 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x6);
String x7 = 'custom parent NOT IN {null} List';
try { x7 += ' brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND Parent__r.Active__c NOT IN :nl ORDER BY Name]); } catch (Exception e) { x7 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x7 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND Parent__r.Active__c NOT IN :nl ORDER BY Name')); } catch (Exception e) { x7 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x7 += ' not brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND (NOT Parent__r.Active__c NOT IN :nl) ORDER BY Name]); } catch (Exception e) { x7 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x7 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND (NOT Parent__r.Active__c NOT IN :nl) ORDER BY Name')); } catch (Exception e) { x7 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x7);
String x8 = 'custom parent IN {null} Set';
try { x8 += ' brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND Parent__r.Active__c IN :ns ORDER BY Name]); } catch (Exception e) { x8 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x8 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND Parent__r.Active__c IN :ns ORDER BY Name')); } catch (Exception e) { x8 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x8 += ' not brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND (NOT Parent__r.Active__c IN :ns) ORDER BY Name]); } catch (Exception e) { x8 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x8 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND (NOT Parent__r.Active__c IN :ns) ORDER BY Name')); } catch (Exception e) { x8 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x8);
String x9 = 'custom parent NOT IN {null} Set';
try { x9 += ' brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND Parent__r.Active__c NOT IN :ns ORDER BY Name]); } catch (Exception e) { x9 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x9 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND Parent__r.Active__c NOT IN :ns ORDER BY Name')); } catch (Exception e) { x9 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x9 += ' not brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND (NOT Parent__r.Active__c NOT IN :ns) ORDER BY Name]); } catch (Exception e) { x9 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x9 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND (NOT Parent__r.Active__c NOT IN :ns) ORDER BY Name')); } catch (Exception e) { x9 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x9);
String x10 = 'custom parent IN {null,true} List';
try { x10 += ' brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND Parent__r.Active__c IN :tl ORDER BY Name]); } catch (Exception e) { x10 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x10 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND Parent__r.Active__c IN :tl ORDER BY Name')); } catch (Exception e) { x10 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x10 += ' not brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND (NOT Parent__r.Active__c IN :tl) ORDER BY Name]); } catch (Exception e) { x10 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x10 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND (NOT Parent__r.Active__c IN :tl) ORDER BY Name')); } catch (Exception e) { x10 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x10);
String x11 = 'custom parent NOT IN {null,true} List';
try { x11 += ' brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND Parent__r.Active__c NOT IN :tl ORDER BY Name]); } catch (Exception e) { x11 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x11 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND Parent__r.Active__c NOT IN :tl ORDER BY Name')); } catch (Exception e) { x11 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x11 += ' not brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND (NOT Parent__r.Active__c NOT IN :tl) ORDER BY Name]); } catch (Exception e) { x11 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x11 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND (NOT Parent__r.Active__c NOT IN :tl) ORDER BY Name')); } catch (Exception e) { x11 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x11);
String x12 = 'custom parent IN {null,true} Set';
try { x12 += ' brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND Parent__r.Active__c IN :ts ORDER BY Name]); } catch (Exception e) { x12 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x12 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND Parent__r.Active__c IN :ts ORDER BY Name')); } catch (Exception e) { x12 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x12 += ' not brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND (NOT Parent__r.Active__c IN :ts) ORDER BY Name]); } catch (Exception e) { x12 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x12 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND (NOT Parent__r.Active__c IN :ts) ORDER BY Name')); } catch (Exception e) { x12 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x12);
String x13 = 'custom parent NOT IN {null,true} Set';
try { x13 += ' brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND Parent__r.Active__c NOT IN :ts ORDER BY Name]); } catch (Exception e) { x13 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x13 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND Parent__r.Active__c NOT IN :ts ORDER BY Name')); } catch (Exception e) { x13 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x13 += ' not brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND (NOT Parent__r.Active__c NOT IN :ts) ORDER BY Name]); } catch (Exception e) { x13 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x13 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND (NOT Parent__r.Active__c NOT IN :ts) ORDER BY Name')); } catch (Exception e) { x13 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x13);
String x14 = 'custom parent = true';
try { x14 += ' brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND Parent__r.Active__c = true ORDER BY Name]); } catch (Exception e) { x14 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x14 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND Parent__r.Active__c = true ORDER BY Name')); } catch (Exception e) { x14 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x14 += ' not brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND (NOT Parent__r.Active__c = true) ORDER BY Name]); } catch (Exception e) { x14 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x14 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND (NOT Parent__r.Active__c = true) ORDER BY Name')); } catch (Exception e) { x14 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x14);
String x15 = 'custom parent = false';
try { x15 += ' brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND Parent__r.Active__c = false ORDER BY Name]); } catch (Exception e) { x15 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x15 += ' query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND Parent__r.Active__c = false ORDER BY Name')); } catch (Exception e) { x15 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x15 += ' not brackets ' + keys([SELECT Name FROM Sb_Formula__c WHERE Name IN ('1','2','3') AND (NOT Parent__r.Active__c = false) ORDER BY Name]); } catch (Exception e) { x15 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x15 += ' not query ' + keys(Database.query('SELECT Name FROM Sb_Formula__c WHERE Name IN (\'1\',\'2\',\'3\') AND (NOT Parent__r.Active__c = false) ORDER BY Name')); } catch (Exception e) { x15 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x15);
Database.rollback(sp);
// next transaction
Savepoint sp = Database.setSavepoint();
Boolean nb = null;
Set<Boolean> nullSet = null;
List<Boolean> nl = new List<Boolean>{ null };
Set<Boolean> ns = new Set<Boolean>{ null };
List<Boolean> tl = new List<Boolean>{ null, true };
Set<Boolean> ts = new Set<Boolean>{ null, true };
Case yes = new Case(Subject = 'yes', SuppliedName = 'Sb_boss', IsEscalated = true);
Case no = new Case(Subject = 'no', SuppliedName = 'Sb_boss', IsEscalated = false);
insert new List<Case>{ yes, no };
insert new List<Case>{ new Case(Subject = '1', SuppliedName = 'Sb_bool', IsEscalated = true, ParentId = yes.Id), new Case(Subject = '2', SuppliedName = 'Sb_bool', IsEscalated = false, ParentId = no.Id), new Case(Subject = '3', SuppliedName = 'Sb_bool', IsEscalated = false) };
String keys(List<SObject> rows) {
    String found = '';
    for (SObject row : rows) found += (String) row.get('Subject');
    return '{' + found + '}';
}
String x0 = 'standard own = null';
try { x0 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND IsEscalated = null ORDER BY Subject]); } catch (Exception e) { x0 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x0 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND IsEscalated = null ORDER BY Subject')); } catch (Exception e) { x0 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x0 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT IsEscalated = null) ORDER BY Subject]); } catch (Exception e) { x0 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x0 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT IsEscalated = null) ORDER BY Subject')); } catch (Exception e) { x0 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x0);
String x1 = 'standard own != null';
try { x1 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND IsEscalated != null ORDER BY Subject]); } catch (Exception e) { x1 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x1 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND IsEscalated != null ORDER BY Subject')); } catch (Exception e) { x1 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x1 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT IsEscalated != null) ORDER BY Subject]); } catch (Exception e) { x1 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x1 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT IsEscalated != null) ORDER BY Subject')); } catch (Exception e) { x1 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x1);
String x2 = 'standard own = nullBoolean';
try { x2 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND IsEscalated = :nb ORDER BY Subject]); } catch (Exception e) { x2 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x2 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND IsEscalated = :nb ORDER BY Subject')); } catch (Exception e) { x2 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x2 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT IsEscalated = :nb) ORDER BY Subject]); } catch (Exception e) { x2 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x2 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT IsEscalated = :nb) ORDER BY Subject')); } catch (Exception e) { x2 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x2);
String x3 = 'standard own != nullBoolean';
try { x3 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND IsEscalated != :nb ORDER BY Subject]); } catch (Exception e) { x3 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x3 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND IsEscalated != :nb ORDER BY Subject')); } catch (Exception e) { x3 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x3 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT IsEscalated != :nb) ORDER BY Subject]); } catch (Exception e) { x3 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x3 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT IsEscalated != :nb) ORDER BY Subject')); } catch (Exception e) { x3 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x3);
String x4 = 'standard own IN null Set';
try { x4 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND IsEscalated IN :nullSet ORDER BY Subject]); } catch (Exception e) { x4 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x4 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND IsEscalated IN :nullSet ORDER BY Subject')); } catch (Exception e) { x4 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x4 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT IsEscalated IN :nullSet) ORDER BY Subject]); } catch (Exception e) { x4 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x4 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT IsEscalated IN :nullSet) ORDER BY Subject')); } catch (Exception e) { x4 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x4);
String x5 = 'standard own NOT IN null Set';
try { x5 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND IsEscalated NOT IN :nullSet ORDER BY Subject]); } catch (Exception e) { x5 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x5 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND IsEscalated NOT IN :nullSet ORDER BY Subject')); } catch (Exception e) { x5 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x5 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT IsEscalated NOT IN :nullSet) ORDER BY Subject]); } catch (Exception e) { x5 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x5 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT IsEscalated NOT IN :nullSet) ORDER BY Subject')); } catch (Exception e) { x5 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x5);
String x6 = 'standard own IN {null} List';
try { x6 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND IsEscalated IN :nl ORDER BY Subject]); } catch (Exception e) { x6 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x6 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND IsEscalated IN :nl ORDER BY Subject')); } catch (Exception e) { x6 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x6 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT IsEscalated IN :nl) ORDER BY Subject]); } catch (Exception e) { x6 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x6 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT IsEscalated IN :nl) ORDER BY Subject')); } catch (Exception e) { x6 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x6);
String x7 = 'standard own NOT IN {null} List';
try { x7 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND IsEscalated NOT IN :nl ORDER BY Subject]); } catch (Exception e) { x7 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x7 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND IsEscalated NOT IN :nl ORDER BY Subject')); } catch (Exception e) { x7 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x7 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT IsEscalated NOT IN :nl) ORDER BY Subject]); } catch (Exception e) { x7 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x7 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT IsEscalated NOT IN :nl) ORDER BY Subject')); } catch (Exception e) { x7 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x7);
String x8 = 'standard own IN {null} Set';
try { x8 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND IsEscalated IN :ns ORDER BY Subject]); } catch (Exception e) { x8 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x8 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND IsEscalated IN :ns ORDER BY Subject')); } catch (Exception e) { x8 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x8 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT IsEscalated IN :ns) ORDER BY Subject]); } catch (Exception e) { x8 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x8 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT IsEscalated IN :ns) ORDER BY Subject')); } catch (Exception e) { x8 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x8);
String x9 = 'standard own NOT IN {null} Set';
try { x9 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND IsEscalated NOT IN :ns ORDER BY Subject]); } catch (Exception e) { x9 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x9 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND IsEscalated NOT IN :ns ORDER BY Subject')); } catch (Exception e) { x9 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x9 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT IsEscalated NOT IN :ns) ORDER BY Subject]); } catch (Exception e) { x9 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x9 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT IsEscalated NOT IN :ns) ORDER BY Subject')); } catch (Exception e) { x9 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x9);
String x10 = 'standard own IN {null,true} List';
try { x10 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND IsEscalated IN :tl ORDER BY Subject]); } catch (Exception e) { x10 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x10 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND IsEscalated IN :tl ORDER BY Subject')); } catch (Exception e) { x10 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x10 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT IsEscalated IN :tl) ORDER BY Subject]); } catch (Exception e) { x10 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x10 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT IsEscalated IN :tl) ORDER BY Subject')); } catch (Exception e) { x10 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x10);
String x11 = 'standard own NOT IN {null,true} List';
try { x11 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND IsEscalated NOT IN :tl ORDER BY Subject]); } catch (Exception e) { x11 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x11 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND IsEscalated NOT IN :tl ORDER BY Subject')); } catch (Exception e) { x11 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x11 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT IsEscalated NOT IN :tl) ORDER BY Subject]); } catch (Exception e) { x11 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x11 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT IsEscalated NOT IN :tl) ORDER BY Subject')); } catch (Exception e) { x11 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x11);
String x12 = 'standard own IN {null,true} Set';
try { x12 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND IsEscalated IN :ts ORDER BY Subject]); } catch (Exception e) { x12 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x12 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND IsEscalated IN :ts ORDER BY Subject')); } catch (Exception e) { x12 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x12 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT IsEscalated IN :ts) ORDER BY Subject]); } catch (Exception e) { x12 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x12 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT IsEscalated IN :ts) ORDER BY Subject')); } catch (Exception e) { x12 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x12);
String x13 = 'standard own NOT IN {null,true} Set';
try { x13 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND IsEscalated NOT IN :ts ORDER BY Subject]); } catch (Exception e) { x13 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x13 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND IsEscalated NOT IN :ts ORDER BY Subject')); } catch (Exception e) { x13 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x13 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT IsEscalated NOT IN :ts) ORDER BY Subject]); } catch (Exception e) { x13 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x13 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT IsEscalated NOT IN :ts) ORDER BY Subject')); } catch (Exception e) { x13 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x13);
String x14 = 'standard own = true';
try { x14 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND IsEscalated = true ORDER BY Subject]); } catch (Exception e) { x14 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x14 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND IsEscalated = true ORDER BY Subject')); } catch (Exception e) { x14 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x14 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT IsEscalated = true) ORDER BY Subject]); } catch (Exception e) { x14 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x14 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT IsEscalated = true) ORDER BY Subject')); } catch (Exception e) { x14 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x14);
String x15 = 'standard own = false';
try { x15 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND IsEscalated = false ORDER BY Subject]); } catch (Exception e) { x15 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x15 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND IsEscalated = false ORDER BY Subject')); } catch (Exception e) { x15 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x15 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT IsEscalated = false) ORDER BY Subject]); } catch (Exception e) { x15 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x15 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT IsEscalated = false) ORDER BY Subject')); } catch (Exception e) { x15 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x15);
Database.rollback(sp);
// next transaction
Savepoint sp = Database.setSavepoint();
Boolean nb = null;
Set<Boolean> nullSet = null;
List<Boolean> nl = new List<Boolean>{ null };
Set<Boolean> ns = new Set<Boolean>{ null };
List<Boolean> tl = new List<Boolean>{ null, true };
Set<Boolean> ts = new Set<Boolean>{ null, true };
Case yes = new Case(Subject = 'yes', SuppliedName = 'Sb_boss', IsEscalated = true);
Case no = new Case(Subject = 'no', SuppliedName = 'Sb_boss', IsEscalated = false);
insert new List<Case>{ yes, no };
insert new List<Case>{ new Case(Subject = '1', SuppliedName = 'Sb_bool', IsEscalated = true, ParentId = yes.Id), new Case(Subject = '2', SuppliedName = 'Sb_bool', IsEscalated = false, ParentId = no.Id), new Case(Subject = '3', SuppliedName = 'Sb_bool', IsEscalated = false) };
String keys(List<SObject> rows) {
    String found = '';
    for (SObject row : rows) found += (String) row.get('Subject');
    return '{' + found + '}';
}
String x0 = 'standard parent = null';
try { x0 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND Parent.IsEscalated = null ORDER BY Subject]); } catch (Exception e) { x0 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x0 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND Parent.IsEscalated = null ORDER BY Subject')); } catch (Exception e) { x0 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x0 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT Parent.IsEscalated = null) ORDER BY Subject]); } catch (Exception e) { x0 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x0 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT Parent.IsEscalated = null) ORDER BY Subject')); } catch (Exception e) { x0 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x0);
String x1 = 'standard parent != null';
try { x1 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND Parent.IsEscalated != null ORDER BY Subject]); } catch (Exception e) { x1 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x1 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND Parent.IsEscalated != null ORDER BY Subject')); } catch (Exception e) { x1 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x1 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT Parent.IsEscalated != null) ORDER BY Subject]); } catch (Exception e) { x1 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x1 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT Parent.IsEscalated != null) ORDER BY Subject')); } catch (Exception e) { x1 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x1);
String x2 = 'standard parent = nullBoolean';
try { x2 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND Parent.IsEscalated = :nb ORDER BY Subject]); } catch (Exception e) { x2 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x2 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND Parent.IsEscalated = :nb ORDER BY Subject')); } catch (Exception e) { x2 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x2 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT Parent.IsEscalated = :nb) ORDER BY Subject]); } catch (Exception e) { x2 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x2 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT Parent.IsEscalated = :nb) ORDER BY Subject')); } catch (Exception e) { x2 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x2);
String x3 = 'standard parent != nullBoolean';
try { x3 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND Parent.IsEscalated != :nb ORDER BY Subject]); } catch (Exception e) { x3 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x3 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND Parent.IsEscalated != :nb ORDER BY Subject')); } catch (Exception e) { x3 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x3 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT Parent.IsEscalated != :nb) ORDER BY Subject]); } catch (Exception e) { x3 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x3 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT Parent.IsEscalated != :nb) ORDER BY Subject')); } catch (Exception e) { x3 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x3);
String x4 = 'standard parent IN null Set';
try { x4 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND Parent.IsEscalated IN :nullSet ORDER BY Subject]); } catch (Exception e) { x4 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x4 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND Parent.IsEscalated IN :nullSet ORDER BY Subject')); } catch (Exception e) { x4 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x4 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT Parent.IsEscalated IN :nullSet) ORDER BY Subject]); } catch (Exception e) { x4 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x4 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT Parent.IsEscalated IN :nullSet) ORDER BY Subject')); } catch (Exception e) { x4 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x4);
String x5 = 'standard parent NOT IN null Set';
try { x5 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND Parent.IsEscalated NOT IN :nullSet ORDER BY Subject]); } catch (Exception e) { x5 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x5 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND Parent.IsEscalated NOT IN :nullSet ORDER BY Subject')); } catch (Exception e) { x5 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x5 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT Parent.IsEscalated NOT IN :nullSet) ORDER BY Subject]); } catch (Exception e) { x5 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x5 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT Parent.IsEscalated NOT IN :nullSet) ORDER BY Subject')); } catch (Exception e) { x5 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x5);
String x6 = 'standard parent IN {null} List';
try { x6 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND Parent.IsEscalated IN :nl ORDER BY Subject]); } catch (Exception e) { x6 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x6 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND Parent.IsEscalated IN :nl ORDER BY Subject')); } catch (Exception e) { x6 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x6 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT Parent.IsEscalated IN :nl) ORDER BY Subject]); } catch (Exception e) { x6 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x6 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT Parent.IsEscalated IN :nl) ORDER BY Subject')); } catch (Exception e) { x6 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x6);
String x7 = 'standard parent NOT IN {null} List';
try { x7 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND Parent.IsEscalated NOT IN :nl ORDER BY Subject]); } catch (Exception e) { x7 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x7 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND Parent.IsEscalated NOT IN :nl ORDER BY Subject')); } catch (Exception e) { x7 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x7 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT Parent.IsEscalated NOT IN :nl) ORDER BY Subject]); } catch (Exception e) { x7 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x7 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT Parent.IsEscalated NOT IN :nl) ORDER BY Subject')); } catch (Exception e) { x7 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x7);
String x8 = 'standard parent IN {null} Set';
try { x8 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND Parent.IsEscalated IN :ns ORDER BY Subject]); } catch (Exception e) { x8 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x8 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND Parent.IsEscalated IN :ns ORDER BY Subject')); } catch (Exception e) { x8 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x8 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT Parent.IsEscalated IN :ns) ORDER BY Subject]); } catch (Exception e) { x8 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x8 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT Parent.IsEscalated IN :ns) ORDER BY Subject')); } catch (Exception e) { x8 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x8);
String x9 = 'standard parent NOT IN {null} Set';
try { x9 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND Parent.IsEscalated NOT IN :ns ORDER BY Subject]); } catch (Exception e) { x9 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x9 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND Parent.IsEscalated NOT IN :ns ORDER BY Subject')); } catch (Exception e) { x9 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x9 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT Parent.IsEscalated NOT IN :ns) ORDER BY Subject]); } catch (Exception e) { x9 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x9 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT Parent.IsEscalated NOT IN :ns) ORDER BY Subject')); } catch (Exception e) { x9 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x9);
String x10 = 'standard parent IN {null,true} List';
try { x10 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND Parent.IsEscalated IN :tl ORDER BY Subject]); } catch (Exception e) { x10 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x10 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND Parent.IsEscalated IN :tl ORDER BY Subject')); } catch (Exception e) { x10 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x10 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT Parent.IsEscalated IN :tl) ORDER BY Subject]); } catch (Exception e) { x10 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x10 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT Parent.IsEscalated IN :tl) ORDER BY Subject')); } catch (Exception e) { x10 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x10);
String x11 = 'standard parent NOT IN {null,true} List';
try { x11 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND Parent.IsEscalated NOT IN :tl ORDER BY Subject]); } catch (Exception e) { x11 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x11 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND Parent.IsEscalated NOT IN :tl ORDER BY Subject')); } catch (Exception e) { x11 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x11 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT Parent.IsEscalated NOT IN :tl) ORDER BY Subject]); } catch (Exception e) { x11 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x11 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT Parent.IsEscalated NOT IN :tl) ORDER BY Subject')); } catch (Exception e) { x11 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x11);
String x12 = 'standard parent IN {null,true} Set';
try { x12 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND Parent.IsEscalated IN :ts ORDER BY Subject]); } catch (Exception e) { x12 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x12 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND Parent.IsEscalated IN :ts ORDER BY Subject')); } catch (Exception e) { x12 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x12 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT Parent.IsEscalated IN :ts) ORDER BY Subject]); } catch (Exception e) { x12 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x12 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT Parent.IsEscalated IN :ts) ORDER BY Subject')); } catch (Exception e) { x12 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x12);
String x13 = 'standard parent NOT IN {null,true} Set';
try { x13 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND Parent.IsEscalated NOT IN :ts ORDER BY Subject]); } catch (Exception e) { x13 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x13 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND Parent.IsEscalated NOT IN :ts ORDER BY Subject')); } catch (Exception e) { x13 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x13 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT Parent.IsEscalated NOT IN :ts) ORDER BY Subject]); } catch (Exception e) { x13 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x13 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT Parent.IsEscalated NOT IN :ts) ORDER BY Subject')); } catch (Exception e) { x13 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x13);
String x14 = 'standard parent = true';
try { x14 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND Parent.IsEscalated = true ORDER BY Subject]); } catch (Exception e) { x14 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x14 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND Parent.IsEscalated = true ORDER BY Subject')); } catch (Exception e) { x14 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x14 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT Parent.IsEscalated = true) ORDER BY Subject]); } catch (Exception e) { x14 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x14 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT Parent.IsEscalated = true) ORDER BY Subject')); } catch (Exception e) { x14 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x14);
String x15 = 'standard parent = false';
try { x15 += ' brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND Parent.IsEscalated = false ORDER BY Subject]); } catch (Exception e) { x15 += ' brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x15 += ' query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND Parent.IsEscalated = false ORDER BY Subject')); } catch (Exception e) { x15 += ' query ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x15 += ' not brackets ' + keys([SELECT Subject FROM Case WHERE SuppliedName = 'Sb_bool' AND (NOT Parent.IsEscalated = false) ORDER BY Subject]); } catch (Exception e) { x15 += ' not brackets ' + e.getTypeName() + ': ' + e.getMessage(); }
try { x15 += ' not query ' + keys(Database.query('SELECT Subject FROM Case WHERE SuppliedName = \'Sb_bool\' AND (NOT Parent.IsEscalated = false) ORDER BY Subject')); } catch (Exception e) { x15 += ' not query ' + e.getTypeName() + ': ' + e.getMessage(); }
System.debug(x15);
Database.rollback(sp);
