// A sub-list of a List<SObject> built by add and of a typed list, then cast.
List<String> out = new List<String>();
List<SObject> base = new List<SObject>();
base.add(new Account(Name = 'a'));
base.add(new Account(Name = 'b'));
List<SObject> part = base.subList(0, 1);
try { List<Account> r = (List<Account>) part; out.add('subList of built ok ' + r.size()); } catch (Exception e) { out.add('subList of built ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Account> typedBase = new List<Account>{ new Account(Name = 'a'), new Account(Name = 'b') };
List<SObject> typedPart = ((List<SObject>) typedBase).subList(0, 1);
try { List<Account> r = (List<Account>) typedPart; out.add('subList of typed ok ' + r.size()); } catch (Exception e) { out.add('subList of typed ' + e.getTypeName() + ': ' + e.getMessage()); }

for (String s : out) System.debug(s);
