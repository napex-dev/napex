List<String> out = new List<String>();
Account typed = new Account(Name = 'Lbl Typed', Type = 'Customer - Direct', Industry = 'Banking');
Account untyped = new Account(Name = 'Lbl Untyped');
insert new List<Account>{ typed, untyped };
Contact c1 = new Contact(LastName = 'Lbl One', AccountId = typed.Id);
Contact c2 = new Contact(LastName = 'Lbl Two', AccountId = untyped.Id);
Contact c3 = new Contact(LastName = 'Lbl Three');
insert new List<Contact>{ c1, c2, c3 };
Task t1 = new Task(Subject = 'Lbl Task', WhatId = typed.Id);
Task t2 = new Task(Subject = 'Lbl Task none');
insert new List<Task>{ t1, t2 };

for (Contact c : [SELECT LastName, toLabel(Account.Type), Account.Industry FROM Contact WHERE Id IN :new List<Id>{ c1.Id, c2.Id, c3.Id } ORDER BY LastName]) {
    out.add('contact ' + c.LastName + ' account ' + (c.Account == null ? 'null' : c.Account.Type + ' / ' + c.Account.Industry));
}
for (Contact c : [SELECT LastName, toLabel(Account.Industry) FROM Contact WHERE Id = :c1.Id]) {
    out.add('industry label ' + c.Account.Industry);
}
for (Task t : [SELECT Subject, toLabel(Account.Type), toLabel(Status) FROM Task WHERE Id IN :new List<Id>{ t1.Id, t2.Id } ORDER BY Subject]) {
    out.add('task ' + t.Subject + ' account ' + (t.Account == null ? 'null' : t.Account.Type) + ' status ' + t.Status);
}
for (Contact c : [SELECT LastName FROM Contact WHERE toLabel(Account.Type) = 'Customer - Direct' AND Id IN :new List<Id>{ c1.Id, c2.Id, c3.Id }]) {
    out.add('where label match ' + c.LastName);
}
try {
    List<Contact> r = Database.query('SELECT Account.Type, toLabel(Account.Type) FROM Contact WHERE Id = \'' + c1.Id + '\'');
    out.add('duplicate ' + r[0].Account.Type);
} catch (Exception e) {
    out.add('duplicate ' + e.getTypeName() + ' ' + e.getMessage());
}
for (String s : out) System.debug(s);
