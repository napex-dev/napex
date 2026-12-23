List<String> out = new List<String>();
try { Network.createExternalUserAsync(new User(), new Contact(LastName = 'X'), new Account(Name = 'X')); out.add('async ok'); } catch (Exception e) { out.add('async ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
