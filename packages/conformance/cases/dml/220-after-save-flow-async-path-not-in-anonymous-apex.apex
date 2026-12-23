List<String> out = new List<String>();
insert new Sb_Async__c(Name = 'anon');
out.add('A now ' + [SELECT COUNT() FROM Task WHERE Subject = 'now:anon']);
out.add('B async ' + [SELECT COUNT() FROM Task WHERE Subject = 'async:anon']);
out.add('C later ' + [SELECT COUNT() FROM Task WHERE Subject = 'later:anon']);
for (Task t : [SELECT Subject FROM Task ORDER BY Subject]) out.add('D row ' + t.Subject);
for (String s : out) System.debug(s);
