// Which overload the org picks: List<Inner> against List<String> (empty or not), and a null cast to an SObject type against List<SObject> and Integer.
List<String> out = new List<String>();
Ovl_Holder h = new Ovl_Holder();
h.add(new List<Ovl_Holder.Item>{ new Ovl_Holder.Item('a'), new Ovl_Holder.Item('b') });
h.add(new List<String>{ 'x' });
h.add(new List<Ovl_Holder.Item>());
h.add(new List<String>());
h.add('plain');
out.add('adds ' + h.log);
out.add('cast null ' + Ovl_Holder.put('m', (Account) null));
out.add('cast null SObject ' + Ovl_Holder.put('m', (SObject) null));
out.add('cast null list ' + Ovl_Holder.put('m', (List<SObject>) null));
out.add('cast null list of Account ' + Ovl_Holder.put('m', (List<Account>) null));
out.add('record ' + Ovl_Holder.put('m', new Account(Name = 'x')));
out.add('list ' + Ovl_Holder.put('m', new List<Account>{ new Account(Name = 'x') }));
out.add('integer ' + Ovl_Holder.put('m', 3));
for (String s : out) System.debug(s);
