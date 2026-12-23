// Math.roundToLong, String.removeStartIgnoreCase and its sisters, Crypto's managed IV, and == between a String and an Object.
System.debug(Math.roundToLong(5));
System.debug(Math.roundToLong(2.5));
System.debug(Math.roundToLong(3.5));
System.debug(Math.roundToLong(-2.5));
System.debug(Math.roundToLong(100 * 1 / 3));
System.debug(Math.roundToLong(2147483648.4));
try { Integer i = null; System.debug(Math.roundToLong(i)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
System.debug('NPSP__Name'.removeStartIgnoreCase('npsp__'));
System.debug('Name'.removeStartIgnoreCase('npsp__'));
System.debug('npsp__npsp__x'.removeStartIgnoreCase('NPSP__'));
System.debug('Name'.removeStartIgnoreCase(''));
try { System.debug('Name'.removeStartIgnoreCase(null)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
System.debug('NameXX'.removeEndIgnoreCase('xx'));
Blob key = Crypto.generateAesKey(128);
Blob hidden = Crypto.encryptWithManagedIV('AES128', key, Blob.valueOf('secret'));
System.debug(hidden.size());
System.debug(Crypto.decryptWithManagedIV('AES128', key, hidden).toString());
System.debug(Crypto.encryptWithManagedIV('AES128', key, Blob.valueOf('secret')) == hidden);
System.debug(Crypto.encryptWithManagedIV('AES128', key, Blob.valueOf('0123456789abcdef')).size());
System.debug(Crypto.encryptWithManagedIV('AES256', Crypto.generateAesKey(256), Blob.valueOf('')).size());
try { Crypto.encryptWithManagedIV('AES256', key, Blob.valueOf('x')); System.debug('ok'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { Crypto.decryptWithManagedIV('AES128', Crypto.generateAesKey(128), hidden); System.debug('ok'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { Crypto.decryptWithManagedIV('AES128', key, Blob.valueOf('short')); System.debug('ok'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { Crypto.encryptWithManagedIV('AES999', key, Blob.valueOf('x')); System.debug('ok'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
System.debug(Crypto.decryptWithManagedIV('AES128-CBC', key, Crypto.encryptWithManagedIV('AES128', key, Blob.valueOf('cbc'))).toString());
System.debug(Crypto.encryptWithManagedIV('AES192', Crypto.generateAesKey(192), Blob.valueOf('x')).size());
Object o = 'abc';
String s = 'ABC';
System.debug(s == o);
System.debug(o == s);
System.debug(s != o);
o = 5;
System.debug(o == s);
o = null;
System.debug(o == s);
Account a = new Account(Name = 'abc');
o = a;
System.debug(s == o);
Schema.SObjectType t = Account.SObjectType;
o = t;
System.debug(o == 'Account');
System.debug(String.valueOf(t) == o);
