// An AccountChangeEvent given a ChangeEventHeader in anonymous Apex (a test class may: Tst_ChangeEventHeader).
AccountChangeEvent evt = new AccountChangeEvent(ChangeEventHeader = new EventBus.ChangeEventHeader());
System.debug('built ' + (evt.ChangeEventHeader != null));
