// WITH SECURITY_ENFORCED in Database.query: from classes compiled at API 57, 60, 63, 65 and 67, and from this script at the current version.
insert new Account(Name = 'Sb Dyn Enforced');
System.debug('57 ' + Sb_DynamicEnforcedOld.count('Sb Dyn Enforced'));
System.debug('60 ' + Sb_DynamicEnforcedV60.count('Sb Dyn Enforced'));
System.debug('63 ' + Sb_DynamicEnforcedV63.count('Sb Dyn Enforced'));
System.debug('65 ' + Sb_DynamicEnforcedV65.count('Sb Dyn Enforced'));
System.debug('66 ' + Sb_DynamicEnforcedV66.count('Sb Dyn Enforced'));
System.debug('67 ' + Sb_DynamicEnforcedV67.count('Sb Dyn Enforced'));
try {
    System.debug('script ' + Database.query('SELECT Id FROM Account WHERE Name = \'Sb Dyn Enforced\' WITH SECURITY_ENFORCED').size());
} catch (Exception e) {
    System.debug('script ' + e.getTypeName() + ': ' + e.getMessage());
}
