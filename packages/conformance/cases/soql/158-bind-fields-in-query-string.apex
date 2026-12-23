insert new List<Account>{ new Account(Name = 'Bind Field A'), new Account(Name = 'Bind Field B'), new Account(Name = 'Bind Field C') };
Sb_SoqlBindFields holder = new Sb_SoqlBindFields();
System.debug('instance ' + holder.byInstanceField().size());
System.debug('static ' + holder.byStaticField().size());
System.debug('static name ' + holder.byStaticField()[0].Name);
System.debug('local first ' + holder.byLocalShadowingField()[0].Name);
System.debug('missing ' + holder.byMissingName());
