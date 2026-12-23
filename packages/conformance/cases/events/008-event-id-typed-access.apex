// A typed event variable reading and writing .Id: does the script compile, and what does the read give.
Sb_Event__e ev = new Sb_Event__e(Note__c = 'n');
System.debug('typed Id ' + ev.Id);
ev.Id = null;
System.debug('assigned null ' + ev.Id);
