Database.DmlOptions opts = new Database.DmlOptions();
opts.optAllOrNone = false;
Account ok = new Account(Name = 'opts ok');
ok.setOptions(opts);
insert ok;
System.debug('inserted ' + (ok.Id != null));
Account bad = new Account();
bad.setOptions(opts);
try {
    insert bad;
    System.debug('statement did not throw ' + (bad.Id == null));
} catch (Exception e) {
    System.debug('statement threw ' + e.getTypeName());
}
Account strict = new Account();
Database.DmlOptions all = new Database.DmlOptions();
all.optAllOrNone = true;
strict.setOptions(all);
try {
    insert strict;
    System.debug('strict did not throw');
} catch (Exception e) {
    System.debug('strict threw ' + e.getTypeName());
}
try {
    ok.setOptions(null);
    System.debug('null options ok');
} catch (Exception e) {
    System.debug('null options ' + e.getTypeName() + ' ' + e.getMessage());
}
