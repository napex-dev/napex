String p = Account.SObjectType.getDescribe().getKeyPrefix();
try { Account a = new Account(Id = p + '0000000000AAAA'); System.debug('ok ' + a.Id); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { Account a = new Account(Id = p + '000000000001ZZZ'); System.debug('ok ' + a.Id); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { Account a = new Account(Id = 'abc'); System.debug('ok ' + a.Id); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { Account a = new Account(Id = ''); System.debug('ok ' + a.Id); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { Account a = new Account(Id = '003000000000001'); System.debug('ok ' + a.Id); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { Account a = new Account(); a.put('Id', '001000000000001'); System.debug('ok ' + a.Id); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { Id x = 'abc'; System.debug('ok ' + x); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { Id x = ''; System.debug('ok ' + x); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { Id x = '001000000000001AAB'; System.debug('ok ' + x); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
