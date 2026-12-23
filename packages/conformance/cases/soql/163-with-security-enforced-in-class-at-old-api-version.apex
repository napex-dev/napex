// WITH SECURITY_ENFORCED in a class: compiled at API 57 and at the current version.
insert new Account(Name = 'Sb Enforced');
System.debug(Sb_SecurityEnforcedOld.count('Sb Enforced'));
System.debug(Sb_SecurityEnforcedOld.count('Sb Enforced none'));
