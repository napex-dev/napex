Integer q0 = Limits.getQueries();
try { Database.query('SELECT NoSuchField FROM Account'); } catch (Exception e) { System.debug('bad field threw ' + e.getTypeName()); }
System.debug('bad field: queries=' + (Limits.getQueries() - q0));
q0 = Limits.getQueries();
try { Database.query('SELECT Id FROM NoSuchObject'); } catch (Exception e) { System.debug('bad object threw ' + e.getTypeName()); }
System.debug('bad object: queries=' + (Limits.getQueries() - q0));
Integer s0 = Limits.getDmlStatements(); Integer r0 = Limits.getDmlRows();
try { delete new List<Account>{ new Account() }; } catch (Exception e) { System.debug('delete without id threw ' + e.getTypeName()); }
System.debug('delete without id: statements=' + (Limits.getDmlStatements() - s0) + ' rows=' + (Limits.getDmlRows() - r0));
s0 = Limits.getDmlStatements(); r0 = Limits.getDmlRows();
Account same = new Account(Name = 'same');
try { insert new List<Account>{ same, same }; } catch (Exception e) { System.debug('duplicate threw ' + e.getTypeName()); }
System.debug('same record twice: statements=' + (Limits.getDmlStatements() - s0) + ' rows=' + (Limits.getDmlRows() - r0));
s0 = Limits.getDmlStatements(); r0 = Limits.getDmlRows();
try { insert (Account) null; } catch (Exception e) { System.debug('null threw ' + e.getTypeName()); }
System.debug('insert null: statements=' + (Limits.getDmlStatements() - s0) + ' rows=' + (Limits.getDmlRows() - r0));
s0 = Limits.getDmlStatements(); r0 = Limits.getDmlRows();
Database.insert(new List<Account>{ new Account(Name = 'x'), new Account() }, false);
System.debug('allOrNone false with a failed row: statements=' + (Limits.getDmlStatements() - s0) + ' rows=' + (Limits.getDmlRows() - r0));
