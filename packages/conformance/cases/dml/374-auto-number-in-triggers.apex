// What triggers see of an auto number: nothing before the insert, the value after it and on update (classes/Dml_Auto.trigger).
Sb_Auto__c a = new Sb_Auto__c(Name = 'trace');
insert a;
System.debug(a.Ref__c);
a.Name = 'trace again';
update a;
System.debug(a.Ref__c);

// A value JSON.deserialize carried past the compiler.
Sb_Auto__c carried = (Sb_Auto__c) JSON.deserialize('{"attributes":{"type":"Sb_Auto__c"},"Name":"trace carried","Ref__c":"mine"}', Sb_Auto__c.class);
insert carried;
