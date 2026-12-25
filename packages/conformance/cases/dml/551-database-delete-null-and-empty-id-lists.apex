// Database.delete of null and empty lists and values, by their static types.
List<Id> noIds = null;
List<Id> empty = new List<Id>();
List<SObject> noRecords = null;
List<Account> noAccounts = null;
Id noId = null;
Account noAccount = null;
SObject noRecord = null;
List<String> out = new List<String>();
try { Database.delete(noIds); out.add('ids returned'); } catch (Exception e) { out.add('ids ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete(noIds, false); out.add('idsFlag returned'); } catch (Exception e) { out.add('idsFlag ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete(noIds, AccessLevel.USER_MODE); out.add('idsLevel returned'); } catch (Exception e) { out.add('idsLevel ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete(noIds, false, AccessLevel.USER_MODE); out.add('idsFlagLevel returned'); } catch (Exception e) { out.add('idsFlagLevel ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete(noRecords); out.add('records returned'); } catch (Exception e) { out.add('records ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete(noRecords, false); out.add('recordsFlag returned'); } catch (Exception e) { out.add('recordsFlag ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete(noRecords, AccessLevel.USER_MODE); out.add('recordsLevel returned'); } catch (Exception e) { out.add('recordsLevel ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete(noRecords, false, AccessLevel.USER_MODE); out.add('recordsFlagLevel returned'); } catch (Exception e) { out.add('recordsFlagLevel ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete(noAccounts); out.add('accounts returned'); } catch (Exception e) { out.add('accounts ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete(noId); out.add('id returned'); } catch (Exception e) { out.add('id ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete(noId, false); out.add('idFlag returned'); } catch (Exception e) { out.add('idFlag ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete(noAccount); out.add('record returned'); } catch (Exception e) { out.add('record ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete(noRecord); out.add('sobject returned'); } catch (Exception e) { out.add('sobject ' + e.getTypeName() + ' ' + e.getMessage()); }
out.add('dml ' + Limits.getDmlStatements() + ' ' + Limits.getDmlRows());
try { out.add('emptyIds ' + Database.delete(empty).size()); } catch (Exception e) { out.add('emptyIds ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('emptyIdsFlag ' + Database.delete(empty, false).size()); } catch (Exception e) { out.add('emptyIdsFlag ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('emptyIdsLevel ' + Database.delete(empty, AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add('emptyIdsLevel ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('emptyIdsFlagLevel ' + Database.delete(empty, false, AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add('emptyIdsFlagLevel ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('emptyRecords ' + Database.delete(new List<SObject>()).size()); } catch (Exception e) { out.add('emptyRecords ' + e.getTypeName() + ' ' + e.getMessage()); }
out.add('dml ' + Limits.getDmlStatements() + ' ' + Limits.getDmlRows());
for (String s : out) System.debug(s);
