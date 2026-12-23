// The Id and the URLs a StandardController gives for a saved record: which length each is.
Account a = new Account(Name = 'Sb_CtrlId');
insert a;
ApexPages.StandardController sc = new ApexPages.StandardController(a);
System.debug('id length ' + sc.getId().length() + ' same ' + (sc.getId() == a.Id) + ' text ' + (sc.getId() == String.valueOf(a.Id)));
System.debug('view ' + (sc.view().getUrl() == '/' + String.valueOf(a.Id).left(15)) + ' ' + sc.view().getUrl().length() + ' redirect ' + sc.view().getRedirect());
Object got = sc.getId();
System.debug('object ' + (got == a.Id));
try { System.assertEquals(a.Id, sc.getId()); System.debug('assertEquals passes'); } catch (Exception e) { System.debug('assertEquals differs'); }
ApexPages.StandardController viewed = new ApexPages.StandardController(new Account(Id = a.Id));
System.debug('from an Id only ' + viewed.getId().length() + ' ' + viewed.view().getUrl().length());
delete a;
