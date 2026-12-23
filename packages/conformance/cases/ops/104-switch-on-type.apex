List<SObject> values = new List<SObject>{ new Account(Name = 'Acme'), new Contact(LastName = 'Doe'), new Lead(), null };
for (SObject o : values) {
  String kind;
  switch on o {
    when Account a {
      kind = 'Account ' + a.Name;
    }
    when Contact c {
      kind = 'Contact ' + c.LastName;
    }
    when else {
      kind = 'else';
    }
  }
  System.debug(kind);
}
SObject s = new Contact(LastName = 'Doe');
switch on s {
  when Account a {
    System.debug('account');
  }
  when Contact c {
    System.debug('contact ' + c.LastName);
  }
}
SObject none = null;
switch on none {
  when Account a {
    System.debug('account');
  }
  when else {
    System.debug('null goes to else');
  }
}
