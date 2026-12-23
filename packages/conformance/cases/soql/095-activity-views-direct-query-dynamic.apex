List<String> out = new List<String>();
Account acc = new Account(Name = 'Acme');
insert acc;
insert new Task(Subject = 'T', WhatId = acc.Id);
for (String q : new List<String>{ 'SELECT Id FROM OpenActivity', 'SELECT Id FROM ActivityHistory', 'SELECT Id FROM OpenActivity WHERE AccountId = \'001000000000000AAA\'', 'SELECT COUNT() FROM ActivityHistory', 'SELECT Id FROM AllActivity' }) {
  try { out.add(q + ' -> ' + Database.query(q).size()); } catch (Exception e) { out.add(q + ' -> ' + e.getTypeName() + ' ' + e.getMessage()); }
}
for (String s : out) System.debug(s);
