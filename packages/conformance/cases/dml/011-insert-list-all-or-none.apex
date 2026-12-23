Account ok = new Account(Name = 'Ok');
Account bad = new Account();
try {
    insert new List<Account>{ ok, bad };
} catch (DmlException e) {
    System.debug(e.getMessage());
    System.debug(e.getNumDml());
    System.debug(e.getDmlIndex(0));
}
System.debug(ok.Id);
System.debug(bad.Id);
